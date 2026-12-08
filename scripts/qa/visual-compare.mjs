/* Visual QA: the new app against the original design prototypes, page by page, at phone (390),
   tablet (768) and laptop (1440). Writes side-by-side PNGs and prints a pixel-diff %.

   Needs (install outside this project's dependencies, e.g. in a scratch folder):
     npm i playwright-core pixelmatch pngjs        and Google Chrome installed (set CHROME= if elsewhere)
   Start three servers first:
     COHORTS_FIXTURES=1 npm run dev                  -> :3000  (test data, no database)
     (cd ../Cohorts/website && python3 -m http.server 8765)
     (cd ../Cohort-Admin/admin && python3 -m http.server 8766)
   Run:  node scripts/qa/visual-compare.mjs [pageName] [phone|tablet|laptop]
   A low diff (under ~2%) means the layout matches; larger numbers are usually different example
   data (admin, kit files) rather than layout. Look at the *-sbs.png images to judge. */
import { chromium } from 'playwright-core';
import fs from 'fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
const APP='http://localhost:3000', DES='http://localhost:8765', ADM='http://localhost:8766';
const PAIRS = [
 ['home',        DES+'/index.html?demo=upcoming&as=guest', '/', 'guest'],
 ['workshops',   DES+'/workshops.html?demo=upcoming&as=guest', '/workshops', 'guest'],
 ['ws-past',     DES+'/workshop.html?id=shortlist-ready-portfolio&as=guest', '/workshops/shortlist-ready-portfolio','guest'],
 ['ws-up',       DES+'/workshop.html?id=write-case-studies&as=guest', '/workshops/write-case-studies','guest'],
 ['login',       DES+'/login-chat-poster.html?as=guest', '/login','guest'],
 ['terms',       DES+'/terms.html?as=guest', '/terms','guest'],
 ['privacy',     DES+'/privacy.html?as=guest', '/privacy','guest'],
 ['404',         DES+'/404.html?as=guest', '/nope-xyz','guest'],
 ['my-ws',       DES+'/app-workshops.html?demo=upcoming&as=member', '/me/workshops','member'],
 ['my-ws-w1',    DES+'/app-workshops.html?as=member#w1', '/me/workshops/shortlist-ready-portfolio','member'],
 ['my-ws-u1',    DES+'/app-workshops.html?as=member#u1', '/me/workshops/write-case-studies','member'],
 ['account',     DES+'/app-account.html?as=member', '/me/account','member'],
 ['home-member', DES+'/index.html?demo=upcoming&as=member', '/','member'],
 ['admin',       ADM+'/admin.html', '/admin','admin'],
];
const W = {phone:[390,844], tablet:[768,1024], laptop:[1440,900]};
const only = process.argv[2]; const wonly = process.argv[3];
const browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const OUT = process.env.OUT || 'qa-out';
fs.mkdirSync(OUT,{recursive:true});
async function shot(ctx, url, w, h, file){
  const p = await ctx.newPage(); await p.setViewportSize({width:w,height:h});
  await p.goto(url,{waitUntil:'load'}).catch(()=>{}); await p.waitForTimeout(1500);
  // scroll through to trigger reveals
  const H = await p.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<H;y+=500){ await p.evaluate(y=>window.scrollTo(0,y),y); await p.waitForTimeout(120);} 
  await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(600);
  await p.screenshot({path:file, fullPage:true}); 
  const info = await p.evaluate(()=>({h:document.documentElement.scrollHeight, sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth}));
  await p.close(); return info;
}
for (const [name,du,ap,who] of PAIRS){
  if(only && only!==name) continue;
  for (const [wn,[w,h]] of Object.entries(W)){
    if(wonly && wonly!==wn) continue;
    const c1 = await browser.newContext({deviceScaleFactor:1});
    const c2 = await browser.newContext({deviceScaleFactor:1});
    if(who!=='guest'){ const p=await c2.newPage(); await p.goto(`${APP}/api/dev/as?u=${who}&next=/nope`).catch(()=>{}); await p.close(); }
    const a = await shot(c1, du, w, h, `${OUT}/${name}-${wn}-design.png`);
    const b = await shot(c2, APP+ap, w, h, `${OUT}/${name}-${wn}-app.png`);
    // side by side
    const A=PNG.sync.read(fs.readFileSync(`${OUT}/${name}-${wn}-design.png`)), B=PNG.sync.read(fs.readFileSync(`${OUT}/${name}-${wn}-app.png`));
    const gap=20, HH=Math.max(A.height,B.height); const S=new PNG({width:A.width+B.width+gap,height:HH}); S.data.fill(128);
    PNG.bitblt(A,S,0,0,A.width,A.height,0,0); PNG.bitblt(B,S,0,0,B.width,B.height,A.width+gap,0);
    fs.writeFileSync(`${OUT}/${name}-${wn}-sbs.png`,PNG.sync.write(S));
    let diff='n/a'; if(A.width===B.width){ const m=Math.max(A.height,B.height); const pa=new PNG({width:A.width,height:m}),pb=new PNG({width:A.width,height:m}); PNG.bitblt(A,pa,0,0,A.width,A.height,0,0); PNG.bitblt(B,pb,0,0,B.width,B.height,0,0); diff=(pixelmatch(pa.data,pb.data,null,A.width,m,{threshold:0.15})/(A.width*m)*100).toFixed(1)+'%'; }
    console.log(name.padEnd(12),wn.padEnd(7),'design h',a.h,'app h',b.h,'| hscroll d/a',a.sw>a.cw,b.sw>b.cw,'| diff',diff);
    await c1.close(); await c2.close();
  }
}
await browser.close();
