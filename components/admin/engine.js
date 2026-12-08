/* The admin, ported from the design (Cohort-Admin/admin/assets): dropdown.js, admin.js, app-menu.js and
   account-menu.js, each turned from a self-running script into a start function. The markup and wording are
   the design's own. What changed: the data comes from the server, every change goes to a server action
   (app/admin/actions.js), and everything the scripts put on <body> goes in the page's wrapper instead,
   because the design CSS is scoped to .pg-admin.

   startAdmin(root, opts) → stop(). Listeners it puts on window and document while starting are recorded
   and taken off by stop(), so React can mount, unmount and mount it again. */

/* ---- dropdown.js ---- */
function startDropdown(root, offs){
  var uid=0, open=null;
  var CHEV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 9.5l5.5 5.5 5.5-5.5"/></svg>';
  var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-8.5"/></svg>';
  var P=HTMLSelectElement.prototype;
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');

  function enhance(sel){
    if(sel.dd||sel.multiple||sel.size>1||sel.hasAttribute('data-native')) return;
    var n=++uid, id=sel.id||('dd'+n);
    var wrap=document.createElement('div'); wrap.className='dd';
    var btn=document.createElement('button'); btn.type='button';
    btn.className=(sel.className?sel.className+' ':'')+'dd-btn'; btn.id=id+'-dd';
    btn.setAttribute('role','combobox'); btn.setAttribute('aria-haspopup','listbox');
    btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls',id+'-list');
    btn.innerHTML='<span class="dd-v"></span><i class="dd-chev">'+CHEV+'</i>';
    var list=document.createElement('ul'); list.className='dd-list'; list.id=id+'-list';
    list.setAttribute('role','listbox'); list.tabIndex=-1;

    var lab=sel.id&&document.querySelector('label[for="'+sel.id+'"]');
    if(lab){ if(!lab.id) lab.id=id+'-lb'; btn.setAttribute('aria-labelledby',lab.id); list.setAttribute('aria-labelledby',lab.id);
      lab.addEventListener('click',function(e){ e.preventDefault(); if(!btn.disabled) btn.focus(); }); }
    else if(sel.getAttribute('aria-label')){ btn.setAttribute('aria-label',sel.getAttribute('aria-label')); list.setAttribute('aria-label',sel.getAttribute('aria-label')); }

    sel.parentNode.insertBefore(wrap,sel); wrap.appendChild(sel); wrap.appendChild(btn); wrap.appendChild(list);
    sel.classList.add('dd-native'); sel.tabIndex=-1; sel.setAttribute('aria-hidden','true');

    var st={sel:sel,wrap:wrap,btn:btn,list:list,items:[],ph:'',active:-1,buf:'',bufT:0,kbAt:0};
    sel.dd=st;
    build(st); sync(st);

    /* code that sets select.value or selectedIndex updates the dropdown */
    ['value','selectedIndex'].forEach(function(k){ var d=Object.getOwnPropertyDescriptor(P,k);
      Object.defineProperty(sel,k,{configurable:true,get:function(){ return d.get.call(this); },set:function(x){ d.set.call(this,x); sync(st); }}); });
    new MutationObserver(function(m){ var re=m.some(function(r){ return r.type==='childList'; }); if(re) build(st); sync(st); })
      .observe(sel,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','aria-invalid','aria-describedby','selected']});
    if(sel.form) sel.form.addEventListener('reset',function(){ setTimeout(function(){ sync(st); }); });

    /* anything that focuses the select (a page's error handling, a label) lands on the button */
    sel.focus=function(o){ btn.focus(o); };
    sel.addEventListener('focus',function(){ btn.focus(); });
    btn.addEventListener('click',function(){ if(Date.now()-st.kbAt<500) return; open===st?close(st):show(st); });
    btn.addEventListener('keydown',function(e){ key(st,e); });
    btn.addEventListener('blur',function(e){ if(open===st&&!wrap.contains(e.relatedTarget)) close(st); });
    list.addEventListener('pointerdown',function(e){ e.preventDefault(); });
    list.addEventListener('mousemove',function(e){ var li=e.target.closest('.dd-o'); if(li) setActive(st,st.items.indexOf(li),false); });
    list.addEventListener('click',function(e){ var li=e.target.closest('.dd-o'); if(li) choose(st,st.items.indexOf(li)); });
  }

  function build(st){
    st.items=[]; st.ph=''; st.list.innerHTML='';
    var grp=null, box=st.list, gn=0;
    Array.prototype.forEach.call(st.sel.options,function(o,i){
      if(i===0&&o.value===''){ st.ph=o.text; return; }   /* "Choose one" is a prompt, not a choice */
      if(o.hidden) return;
      /* <optgroup> becomes a labelled group with a small heading; options outside a group go back to the list */
      var g=o.parentNode.tagName==='OPTGROUP'?o.parentNode:null;
      if(g!==grp){ grp=g;
        if(g){ var gl=document.createElement('li'), gid=st.list.id+'-g'+(gn++); gl.className='dd-grp'; gl.setAttribute('role','group'); gl.setAttribute('aria-labelledby',gid);
          gl.innerHTML='<div class="dd-g" id="'+gid+'" role="presentation"></div><ul class="dd-gl" role="none"></ul>'; gl.firstChild.textContent=g.label;
          st.list.appendChild(gl); box=gl.lastChild; }
        else box=st.list; }
      var li=document.createElement('li'), hint=o.getAttribute('data-hint');
      li.className='dd-o'; li.id=st.list.id+'-'+st.items.length; li.setAttribute('role','option');
      li.innerHTML='<span class="dd-t"></span>'+(hint?'<span class="dd-h"></span>':'')+'<i class="dd-tick">'+TICK+'</i>';
      li.firstChild.textContent=o.text; if(hint) li.children[1].textContent=hint;
      if(o.disabled) li.setAttribute('aria-disabled','true');
      li.style.setProperty('--i',st.items.length);
      li.opt=o; st.items.push(li); box.appendChild(li);
    });
  }

  function sync(st){
    var s=st.sel, i=s.selectedIndex;
    var o=s.options[i], empty=!o||(i===0&&o.value==='');
    st.btn.firstChild.textContent=empty?st.ph:o.text;
    st.btn.classList.toggle('is-empty',empty);
    st.items.forEach(function(li){ li.setAttribute('aria-selected',!empty&&li.opt===o?'true':'false'); });
    st.btn.disabled=s.disabled;
    ['aria-invalid','aria-describedby'].forEach(function(a){ var v=s.getAttribute(a); if(v==null) st.btn.removeAttribute(a); else st.btn.setAttribute(a,v); });
  }

  function cur(st){ for(var i=0;i<st.items.length;i++) if(st.items[i].getAttribute('aria-selected')==='true') return i; return -1; }
  function ok(st,i){ return st.items[i]&&st.items[i].getAttribute('aria-disabled')!=='true'; }
  function step(st,from,dir){ for(var i=from;i>=0&&i<st.items.length;i+=dir) if(ok(st,i)) return i; return -1; }

  function setActive(st,i,scroll){
    if(i<0||!st.items[i]) return;
    if(st.items[st.active]) st.items[st.active].classList.remove('is-active');
    st.active=i; var li=st.items[i]; li.classList.add('is-active');
    st.btn.setAttribute('aria-activedescendant',li.id);
    if(scroll){ var l=st.list, t=li.offsetTop, b=t+li.offsetHeight;
      if(t<l.scrollTop+6) l.scrollTop=t-6; else if(b>l.scrollTop+l.clientHeight-6) l.scrollTop=b-l.clientHeight+6; }
  }

  function show(st,at){
    if(st.btn.disabled||!st.items.length) return;
    if(open&&open!==st) close(open);
    open=st; var l=st.list;
    l.classList.remove('up'); l.style.removeProperty('--dd-x');
    st.wrap.classList.add('open'); st.btn.setAttribute('aria-expanded','true');
    var c=cur(st); setActive(st,at!=null?at:(c>=0?c:step(st,0,1)),true);
    /* keep the list on screen: nudge it left at the right edge; scroll the page or open upwards at the bottom */
    var r=l.getBoundingClientRect(), vw=document.documentElement.clientWidth;
    if(r.right>vw-12) l.style.setProperty('--dd-x',Math.round(vw-12-r.right)+'px');
    var below=parseFloat(getComputedStyle(l).getPropertyValue('--dd-below'))||16, over=r.bottom+8-(innerHeight-below);
    if(over>0){ var se=document.scrollingElement||document.documentElement, room=se.scrollHeight-innerHeight-se.scrollTop;
      if(room>=over) window.scrollBy({top:over,behavior:still&&still.matches?'auto':'smooth'});
      else if(st.btn.getBoundingClientRect().top-12>r.height+12) l.classList.add('up'); }
  }

  function close(st){
    st.wrap.classList.remove('open'); st.btn.setAttribute('aria-expanded','false'); st.btn.removeAttribute('aria-activedescendant');
    if(st.items[st.active]) st.items[st.active].classList.remove('is-active'); st.active=-1;
    if(open===st) open=null;
  }

  function choose(st,i){
    if(!ok(st,i)) return;
    var o=st.items[i].opt, changed=!o.selected||st.btn.classList.contains('is-empty');
    close(st); st.btn.focus();
    if(!changed) return;
    st.sel.value=o.value;
    st.sel.dispatchEvent(new Event('input',{bubbles:true}));
    st.sel.dispatchEvent(new Event('change',{bubbles:true}));
  }

  function find(st,ch){
    clearTimeout(st.bufT); st.bufT=setTimeout(function(){ st.buf=''; },600);
    st.buf+=ch.toLowerCase();
    var n=st.items.length, from=st.active<0?0:st.active+(st.buf.length===1?1:0);
    for(var k=0;k<n;k++){ var i=(from+k)%n; if(ok(st,i)&&st.items[i].firstChild.textContent.toLowerCase().indexOf(st.buf)===0) return i; }
    return -1;
  }

  function key(st,e){
    var k=e.key, isOpen=open===st, last=st.items.length-1, typed=k.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
    if(!isOpen){
      if(k==='ArrowDown'||k==='ArrowUp'||k==='Enter'||k===' '){ e.preventDefault(); st.kbAt=Date.now(); show(st); }
      else if(k==='Home'||k==='End'){ e.preventDefault(); show(st,k==='Home'?step(st,0,1):step(st,last,-1)); }
      else if(typed){ var j=find(st,k); show(st,j>=0?j:null); }
      return;
    }
    var a=st.active;
    if(k==='ArrowDown'){ e.preventDefault(); setActive(st,step(st,a+1,1),true); }
    else if(k==='ArrowUp'){ e.preventDefault(); if(e.altKey){ st.kbAt=Date.now(); choose(st,a); } else setActive(st,step(st,a-1,-1),true); }
    else if(k==='Home'){ e.preventDefault(); setActive(st,step(st,0,1),true); }
    else if(k==='End'){ e.preventDefault(); setActive(st,step(st,last,-1),true); }
    else if(k==='PageDown'){ e.preventDefault(); setActive(st,step(st,Math.min(a+5,last),-1),true); }
    else if(k==='PageUp'){ e.preventDefault(); setActive(st,step(st,Math.max(a-5,0),1),true); }
    else if(k==='Enter'||(k===' '&&!st.buf)){ e.preventDefault(); st.kbAt=Date.now(); choose(st,a); }
    else if(k==='Escape'){ e.preventDefault(); e.stopPropagation(); close(st); }
    else if(k==='Tab'){ close(st); }
    else if(typed){ e.preventDefault(); var j=find(st,k); if(j>=0) setActive(st,j,true); }
  }

  document.addEventListener('pointerdown',function(e){ if(open&&!open.wrap.contains(e.target)) close(open); },true);
  window.addEventListener('resize',function(){ if(open) close(open); });

  function scan(root){ (root.querySelectorAll?root:document).querySelectorAll('select').forEach(enhance); if(root.tagName==='SELECT') enhance(root); }
  function start(){
    scan(root);
    var mo=new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(nd){ if(nd.nodeType===1) scan(nd); }); }); })
      ; mo.observe(root,{childList:true,subtree:true}); offs.push(function(){ mo.disconnect(); });
  }
  start();
}
/* ---- admin.js ---- */
function startAdminView(root, opts, offs){
  /* opts.data is built on the server (lib/cohorts/admin-data.js) in the shape the design's demo data had:
     { today, ws, team, admins, group, members }. Changes go to the server actions in app/admin/actions.js;
     the page updates at once and, if the server says no, says why and reloads the data. */
  var A=opts.actions||{};
  var D={DOMAIN:'rockpaperscissors.studio',members:[],addDays:function(s,n){ var d=new Date(s+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }};
  var SITE=String(opts.site||'cohorts.rockpaperscissors.studio').replace(/^https?:\/\//,'').replace(/\/$/,'')+'/workshops/';
  var APP_WS='/me/workshops', APP_ACC='/me/account';
  var S={ws:[],team:[],former:[],admins:[],group:''}, MEM={};
  function apply(data){ data=data||{}; S={ws:data.ws||[],team:data.team||[],former:data.former||[],admins:data.admins||[],group:data.group||''}; D.members=data.members||[]; MEM={}; D.members.forEach(function(m){ MEM[m.id]=m; }); }
  apply(opts.data);
  if(opts.loadError) D.DEMO='error';
  var ME=String(opts.me||'').trim().toLowerCase();
  var NOW=Date.now(), TODAY=(opts.data&&opts.data.today)||new Date().toISOString().slice(0,10);
  /* talking to the server. Every call answers { ok, error?, ... }. */
  var busy=0;
  function call(name,args,quiet){ busy++; return Promise.resolve().then(function(){ return A[name](args); }).then(function(r){ busy--; if(!r||!r.ok){ if(quiet) toast((r&&r.error)||'That didn’t work. Check your connection and try again.'); else fail(r&&r.error); return null; } return r; },function(e){ busy--; console.error('[admin] '+name,e); if(quiet) toast('That didn’t work. Check your connection and try again.'); else fail(); return null; }); }
  function fail(msg){ toast(msg||'That didn’t save. Check your connection and try again.'); reload(); }
  function reload(){ if(!A.load) return; Promise.resolve(A.load()).then(function(r){ if(r&&r.ok){ apply(r.data); NOW=Date.now(); if(!(form&&form.changed().length)) route(); else railDot(); } }).catch(function(){}); }
  /* server-side copies of a workshop leave out what the editor adds for itself */
  function wire(w){ var o=clone(w); delete o.regs; delete o.left; delete o.trash; delete o.mails;
    ['pic','mailPic'].forEach(function(k){ if(o[k]) o[k]={name:o[k].name,size:o[k].size,src:o[k].src}; });
    o.files=(o.files||[]).map(function(f){ return {id:f.id,title:f.title,line:f.line,file:f.file&&{name:f.file.name,size:f.file.size,src:f.file.src}}; });
    return o; }
  function uploading(w){ return ['pic','mailPic'].some(function(k){ return w[k]&&w[k].up; })||(w.files||[]).some(function(f){ return f.file&&f.file.up; }); }

  /* ---------- small helpers ---------- */
  function $(s,r){ return (r||document).querySelector(s); }
  function $$(s,r){ return [].slice.call((r||document).querySelectorAll(s)); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function dt(s){ return new Date(s+'T12:00:00+05:30'); }
  function fd(s,o){ if(!s) return ''; o=o||{}; var opt={day:'numeric',month:o.long?'long':'short',timeZone:'Asia/Kolkata'};
    if(o.wd) opt.weekday=o.long?'long':'short'; if(s.slice(0,4)!==TODAY.slice(0,4)||o.y) opt.year='numeric';
    return dt(s).toLocaleDateString('en-GB',opt).replace(',',''); }
  function ft(t){ if(!t) return ''; var h=+t.slice(0,2); return (h%12||12)+':'+t.slice(3,5)+' '+(h<12?'am':'pm'); }
  function days(a,b){ return Math.round((dt(b)-dt(a))/864e5); }
  function ago(s){ var n=days(s,TODAY); return n<=0?'Today':n===1?'Yesterday':n<7?n+' days ago':fd(s); }
  function pl(n,a,b){ return n+' '+(n===1?a:(b||a+'s')); }
  function and(a){ return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]; }
  function inr(n){ return '₹'+Number(n).toLocaleString('en-IN'); }
  function size(b){ return b>=1e6?(b/1e6).toFixed(1).replace(/\.0$/,'')+' MB':Math.max(1,Math.round(b/1e3))+' KB'; }
  function uid(p){ return p+Date.now().toString(36).slice(-5)+Math.floor(Math.random()*90+10); }
  function slugify(s){ return String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,''); }
  function okMail(s){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
  function okMeet(s){ return /^(https?:\/\/)?meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}\/?$/i.test(String(s||'').trim()); }
  function ytId(s){ s=String(s||'').trim(); if(/^[\w-]{11}$/.test(s)) return s; var m=/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/.exec(s); return m?m[1]:''; }
  function first(n){ return String(n||'').split(' ')[0]; }
  function T(k){ return S.team.filter(function(t){ return t.key===k; })[0]||S.former.filter(function(t){ return t.key===k; })[0]||{key:k,name:'Someone no longer listed',role:'',color:'#B9AAFF',photo:false}; }
  function onTeam(k){ return S.team.some(function(t){ return t.key===k; }); }
  function W(id){ return S.ws.filter(function(w){ return w.id===id; })[0]; }
  function isAdmin(e){ return S.admins.some(function(a){ return a.email===e; }); }
  function whoIs(e){ var t=S.team.filter(function(x){ return x.email===e; })[0]; if(t) return t.name; var m=D.members.filter(function(x){ return x.email===e; })[0]; return m?m.name:''; }
  function initial(n){ return (String(n||'?').trim()[0]||'?').toUpperCase(); }

  var IC={
    home:'<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    people:'<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="8" r="2.4"/><path d="M16 13.6c2.3.1 4 1.5 4.5 4"/>',
    chat:'<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
    star:'<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>',
    team:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>',
    gear:'<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 5.5 8-5.5"/>',
    arr:'<path d="M5 12h14M13 6l6 6-6 6"/>', back:'<path d="M19 12H5M11 6l-6 6 6 6"/>', chev:'<path d="M9 6l6 6-6 6"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
    up:'<path d="M12 19V5M6 11l6-6 6 6"/>', down:'<path d="M12 5v14M6 13l6 6 6-6"/>', plus:'<path d="M12 5v14M5 12h14"/>',
    lock:'<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upl:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    search:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    ext:'<path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"/>',
    img:'<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="9.5" cy="10" r="1.6"/><path d="M5 17l4.5-4.5 3 3 2.5-2.5L20 18"/>',
    file:'<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/>',
    play:'<path d="M8 5.5v13l11-6.5z"/>'
  };
  function ic(n,c){ return '<svg class="ad-ic'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>'; }
  var BUB='<svg viewBox="14 18 92 96" aria-hidden="true"><g transform="rotate(-4 60 88)"><path d="M34.2 82L25 108L52.6 82Z" fill="#1E1A2E" stroke="#1E1A2E" stroke-width="7" stroke-linejoin="round"/><rect x="14" y="18" width="92" height="70" rx="30.8" fill="#1E1A2E"/><g fill="#FFF7EC"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2"/><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2"/></g></g></svg>';
  function photo(t,c){ if(!t) return ''; return '<i class="ad-ph'+(c?' '+c:'')+'" style="--c:'+t.color+'" aria-hidden="true">'+
    (t.photoData||t.photo?'<img src="'+esc(t.photoData||t.photo)+'" alt="" loading="lazy">':'<b class="ad-bub">'+BUB+'</b>')+'</i>'; }
  function av(name,c){ return '<i class="ad-av'+(c?' '+c:'')+'" aria-hidden="true">'+esc(initial(name))+'</i>'; }

  /* ---------- toast, ask, drawer ---------- */
  var toastEl=$('#toast'), toastT=0;
  function toast(msg,undo){ clearTimeout(toastT); toastEl.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button type="button" class="ad-undo">Undo</button>':'');
    toastEl.classList.add('on'); toastEl.classList.toggle('ad-tst-u',!!undo);
    if(undo) toastEl.querySelector('.ad-undo').onclick=function(){ undo(); toastEl.classList.remove('on'); };
    toastT=setTimeout(function(){ toastEl.classList.remove('on'); },undo?6000:3200); }
  var dlg=$('#dlg');
  /* ask({title, body, ok, cancel, red, field}) → Promise of true/false (or the typed text when field is set) */
  function ask(o){ return new Promise(function(res){
    dlg.innerHTML='<form method="dialog"><h2>'+o.title+'</h2>'+(o.body?'<p class="ad-dlg-p">'+o.body+'</p>':'')+
      (o.field?'<label class="ad-lb" for="dlgF">'+o.field+' <span class="ad-opt">Optional</span></label><textarea class="ad-in ad-ta" id="dlgF" rows="3"></textarea>':'')+
      '<div class="ad-dlg-acts"><button class="btn '+(o.red?'ad-red':'b-ink')+' ad-save" value="ok">'+o.ok+'</button><button class="tl" value="no">'+(o.cancel||'Cancel')+'</button></div></form>';
    var done=false; function fin(v){ if(done) return; done=true; res(v); }
    dlg.onclose=function(){ var f=$('#dlgF',dlg); fin(dlg.returnValue==='ok'?(o.field?{text:f?f.value.trim():''}:true):false); };
    dlg.returnValue=''; dlg.showModal(); var b=dlg.querySelector(o.red?'.tl':'.ad-save'); if(b) b.focus(); }); }
  dlg.addEventListener('click',function(e){ if(e.target===dlg) dlg.close('no'); });

  var drw=$('#drw'), DH={}, drwGuard=null;
  function openDrawer(html,handlers,guard){ var was=drw.open; drw.innerHTML='<div class="ad-drw-in">'+html+'</div>'; DH=handlers||{}; drwGuard=guard||null;
    if(!was){ drw.showModal(); drw.scrollTop=0; var f=drw.querySelector('h2'); if(f){ f.tabIndex=-1; f.focus({preventScroll:true}); } } }
  function closeDrawer(force){ if(!drw.open) return; if(!force&&drwGuard&&drwGuard()){ ask({title:'Close without saving?',body:'Your changes here aren’t saved.',ok:'Close without saving',cancel:'Keep editing',red:true}).then(function(y){ if(y) { drwGuard=null; drw.close(); } }); return; } drw.close(); }
  drw.addEventListener('cancel',function(e){ if(drwGuard&&drwGuard()){ e.preventDefault(); closeDrawer(); } });
  drw.addEventListener('click',function(e){ if(e.target===drw){ closeDrawer(); return; } var c=e.target.closest('[data-x]'); if(c){ closeDrawer(); return; } if(DH.click) DH.click(e); });
  drw.addEventListener('input',function(e){ if(DH.input) DH.input(e); });
  drw.addEventListener('change',function(e){ if(DH.change) DH.change(e); });

  function copy(text,msg){ (navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(function(){ toast(msg); },function(){
    var t=document.createElement('textarea'); t.value=text; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); toast(msg); }catch(e){ toast('Couldn’t copy. Select it and copy by hand.'); } t.remove(); }); }
  function csv(rows,name){ var t=rows.map(function(r){ return r.map(function(c){ c=String(c==null?'':c); return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c; }).join(','); }).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+t],{type:'text/csv'})); a.download=name; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },800); toast('Downloaded '+name); }

  /* ---------- sign out: the account menu (assets/account-menu.js) and the phone menu (assets/app-menu.js) call this ---------- */
  var signOut=function(){
    function go(){ form=null; Promise.resolve(opts.endSession&&opts.endSession()).catch(function(){}); root.classList.add('ad-gated','ad-signedout'); document.title='Signed out · Cohorts';
      [].forEach.call(document.querySelectorAll('.ad-rail, .tb .nav, .ad-out, .tb .me, .am-btn, .am-panel, .ad-bar, .acm-pop'),function(e){ e.parentNode.removeChild(e); });
      view.innerHTML='<section class="ad-card ad-gate"><p class="ad-kick">Admin</p><h1>You’re signed <span class="it">out.</span></h1>'+
        '<p>You’re signed out of admin and of the website on this browser.</p><p>To come back, sign in again with your work email.</p>'+
        '<a class="btn b-ink" href="/login?next=%2Fadmin" data-act="again">Sign in again<span class="ar">'+ic('arr')+'</span></a></section>';
      $('[data-act="again"]').onclick=function(e){ e.preventDefault(); location.href='/login?next=%2Fadmin'; };
      var h1=view.querySelector('h1'); h1.tabIndex=-1; h1.focus({preventScroll:true}); scrollTo(0,0); }
    if(form&&form.changed().length){ ask({title:'Sign out without saving?',body:'Your changes to '+form.what+' aren’t saved yet.',ok:'Sign out without saving',cancel:'Keep editing',red:true}).then(function(y){ if(y) go(); }); return; }
    go(); };

  /* ---------- gate: only emails on the admin list get past this ---------- */
  var meT=S.team.filter(function(t){ return t.email===ME; })[0], meName=meT?first(meT.name):(whoIs(ME)?first(whoIs(ME)):(opts.meName?first(opts.meName):ME.split('@')[0]));
  $('#meName').textContent=meName; $('#meAv').textContent=initial(meName);
  var view=$('#view');
  if(opts.gate){
    root.classList.add('ad-gated'); document.title='Cohorts';
    $('.tb .nav').innerHTML='<a href="'+APP_WS+'">Workshops</a><a href="'+APP_ACC+'">Your account</a>';
    var rl=$('.ad-rail'); if(rl) rl.remove(); var out=$('.ad-out'); if(out) out.remove();
    var mel=$('.tb .me'); if(mel){ mel.setAttribute('href',APP_ACC); mel.setAttribute('data-label','Your account'); mel.setAttribute('aria-label','Your account'); }
    view.innerHTML='<section class="ad-card ad-gate"><p class="ad-kick">Admin</p><h1>This page is for <span class="it">the Cohorts team.</span></h1>'+
      '<p>You’re signed in as <b>'+esc(ME)+'</b>, and that email isn’t on the admin list.</p><p>If you’re on the team, ask someone who already has access to add your email in Admin, Settings.</p>'+
      '<a class="btn b-ink" href="'+APP_WS+'">Go to your Workshops page<span class="ar">'+ic('arr')+'</span></a></section>';
    return {signOut:signOut};
  }

  /* ---------- workshops: state ---------- */
  function wStart(w){ return w.date?new Date(w.date+'T'+(w.time||'19:00')+':00+05:30').getTime():0; }
  function happened(w){ return !!w.date&&wStart(w)+(w.mins||0)*6e4<=NOW; }
  function stage(w){ if(w.status==='draft') return 'draft'; if(w.status==='cancelled') return 'cancelled'; var s=wStart(w);
    if(NOW<s) return 'open'; if(NOW<s+w.mins*6e4) return 'live'; return w.yt?'done':'rec'; }
  var STG={draft:['Draft','mu'],open:['Open for sign-ups','mint'],live:['Live now','tom'],rec:['Needs the recording','tom'],done:['Done','ink'],cancelled:['Cancelled','mu']};
  function stHTML(w){ var s=STG[stage(w)]; return '<span class="ad-st ad-st-'+s[1]+'">'+s[0]+(w.hidden?', hidden from the site':'')+'</span>'; }
  /* spots: the site shows "N of CAP spots left", and "No spots left" once they're all taken. People who cancel give their spot back. */
  function spotsLeft(w){ return Math.max(0,(w.cap||0)-w.regs.length); }
  function spotsTxt(w){ var l=spotsLeft(w); return !(w.cap>=1)?'No number of spots yet':l?l+' of '+w.cap+' spots left':'No spots left: all '+w.cap+' are taken'; }
  /* members who turned on "Email me when a workshop is announced" in Your account: publishing emails them */
  function fans(){ return D.members.filter(function(m){ return m.notify; }).length; }
  function hostNames(keys){ return and(keys.map(function(k){ var t=T(k); return t?first(t.name):k; })); }
  var CHECK=[['title','Title'],['date','Date and time'],['hosts','Who’s teaching'],['summary','What it’s about'],['meet','Google Meet link'],['pic','Cover']];
  function missing(w){ var m=[];
    if(!w.title.trim()) m.push(['title','Title']);
    if(!w.date) m.push(['date','Date and time']); else if(wStart(w)<=NOW&&w.status==='draft') m.push(['date','A date that’s still ahead']);
    if(!w.hosts.length) m.push(['hosts','Who’s teaching']);
    if(!w.summary.trim()) m.push(['summary','What it’s about']);
    if(!okMeet(w.meet)) m.push(['meet','Google Meet link']);
    if(!w.pic) m.push(['pic','Cover']);
    return m; }
  function sortWs(a,b){ var o={live:0,draft:1,open:2,rec:3,done:4,cancelled:5}, sa=o[stage(a)], sb=o[stage(b)];
    if(sa!==sb) return sa-sb; return sa<3?(a.date||'9')<(b.date||'9')?-1:1:(a.date<b.date?1:-1); }

  /* ---------- shell: routes, nav, save bar ---------- */
  var H={}, form=null, cur=location.hash, JUMP='';
  ['click','input','change','keydown','dragover','dragleave','drop','submit','mouseover','mouseout','focusin'].forEach(function(ev){ view.addEventListener(ev,function(e){ if(H[ev]) H[ev](e); }); });
  view.addEventListener('click',function(e){ var a=e.target.closest('a[data-j]'); if(a) JUMP=a.getAttribute('data-j'); },true);

  var bar=document.createElement('div'); bar.className='ad-bar'; bar.setAttribute('role','region'); bar.setAttribute('aria-label','Unsaved changes');
  bar.innerHTML='<p id="barMsg"></p><button type="button" class="tl" id="barX">Cancel</button><button type="button" class="btn b-ink ad-save" id="barS">Save</button>';
  root.appendChild(bar); offs.push(function(){ bar.remove(); });
  $('#barX').onclick=function(){ if(form&&form.revert) form.revert(); };
  $('#barS').onclick=function(){ if(form) form.save(); };
  function dirtyCheck(){ var ch=form?form.changed():[]; bar.classList.toggle('on',ch.length>0); root.classList.toggle('ad-dirty',ch.length>0);
    if(ch.length) $('#barMsg').innerHTML='<b>Not saved yet:</b> '+esc(ch.length>3?ch.slice(0,3).join(', ')+' and '+(ch.length-3)+' more':and(ch)); }
  addEventListener('keydown',function(e){ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){ e.preventDefault(); if(form&&form.changed().length) form.save(); } });
  document.addEventListener('keydown',function(e){ var l=e.target; if(l.tagName==='LABEL'&&l.getAttribute('role')==='button'&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); var i=document.getElementById(l.htmlFor); if(i) i.click(); } });
  addEventListener('beforeunload',function(e){ if(form&&form.changed().length){ e.preventDefault(); e.returnValue=''; } });

  addEventListener('hashchange',function(){
    var to=location.hash, wid=(/^#w\/([^/]+)/.exec(to)||[])[1];
    if(form&&form.changed().length&&!(form.wid&&wid===form.wid)){
      history.replaceState(null,'',cur);
      ask({title:'Leave without saving?',body:'Your changes to '+form.what+' aren’t saved yet.',ok:'Leave without saving',cancel:'Keep editing',red:true}).then(function(y){ if(y){ form=null; E=null; dirtyCheck(); location.hash=to; } });
      return; }
    cur=to; route(true); });

  var SECT={overview:'Overview',workshops:'Workshops',members:'Members',team:'Team',settings:'Settings',profile:'Your profile'};
  function route(nav){
    var h=location.hash.replace(/^#\/?/,'')||'overview', p=h.split('/'), sec=p[0]==='w'?'workshops':p[0];
    if(!SECT[sec]){ sec='overview'; p=['overview']; }
    if(drw.open) closeDrawer(true);
    if(toastEl.classList.contains('ad-tst-u')){ clearTimeout(toastT); toastEl.classList.remove('on'); }
    if(!(p[0]==='w'&&form&&form.wid===p[1])&&!(form&&form.keep===h)){ form=null; if(p[0]!=='w') E=null; }
    $$('.ad-rail a, .tb .nav a, .am-panel a, .acm-pop a').forEach(function(a){ var hr=(a.getAttribute('href')||'').replace(/^#/,''); if(hr===sec) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
    H={};
    if(D.DEMO==='loading'||D.DEMO==='error') waitView(sec,D.DEMO);
    else if(p[0]==='w') editor(p[1],p[2]); else ({overview:overview,workshops:workshops,members:members,team:team,settings:settings,profile:profile})[sec]();
    /* on Your profile the top bar leaves out your initial: that page has Sign out itself */
    root.classList.toggle('ad-onprof',sec==='profile');
    document.title=(p[0]==='w'&&E?(E.w.title||'New workshop'):SECT[sec])+' · Admin · Cohorts';
    dirtyCheck(); railDot();
    if(nav){ var j=JUMP&&document.getElementById(JUMP); if(j){ j.scrollIntoView({block:/^w-/.test(JUMP)?'center':'start'}); var f=j.querySelector('input:not([type=file]),textarea,button,label[role=button],select'); if(f) f.focus({preventScroll:true}); }
      else { scrollTo(0,0); var h1=view.querySelector('h1'); if(h1){ h1.tabIndex=-1; h1.focus({preventScroll:true}); } } }
    JUMP=''; }
  /* while the data loads: grey shapes where the content will be. If it can't load: say so and offer to try again. */
  function waitView(sec,kind){ var t=SECT[sec];
    if(kind==='error'){ view.innerHTML=head(t)+'<div class="ad-card ad-err" role="alert"><p class="ad-nt">We couldn’t load '+(sec==='overview'?'the overview':t.toLowerCase())+'</p><p class="ad-ns">Check your internet connection and try again. Nothing you saved is lost.</p><div class="ad-wk-a"><button type="button" class="btn b-ink ad-save" data-act="retry">Try again</button></div></div>';
      H.click=function(e){ if(e.target.closest('[data-act="retry"]')) location.reload(); }; return; }
    function b(c){ return '<span class="ad-sk '+(c||'')+'"></span>'; }
    var body=sec==='overview'?'<div class="ad-skg">'+b('ad-sk-strip')+b('ad-sk-hero')+'<div class="ad-skt">'+b('ad-sk-tile')+b('ad-sk-tile')+b('ad-sk-tile')+b('ad-sk-tile')+'</div></div>'
      :sec==='team'?'<div class="ad-skt ad-skt-3">'+[1,2,3,4,5,6].map(function(){ return b('ad-sk-tile'); }).join('')+'</div>'
      :'<div class="ad-card ad-skl">'+[1,2,3,4,5,6].map(function(){ return '<div>'+b('ad-sk-av')+'<span>'+b('ad-sk-l1')+b('ad-sk-l2')+'</span></div>'; }).join('')+'</div>';
    view.innerHTML=head(t)+'<div aria-busy="true"><p class="sr" role="status">Loading</p>'+body+'</div>'; }
  function railDot(){ var n=D.DEMO==='loading'||D.DEMO==='error'?0:needs().length, d=$('#railN'); if(d){ d.textContent=n||''; d.hidden=!n; d.setAttribute('aria-label',pl(n,'thing')+' need you'); } }
  function head(title,kick,actions){ return '<header class="ad-hd"><div>'+(kick?'<p class="ad-kick">'+kick+'</p>':'')+'<h1>'+title+'</h1></div>'+(actions?'<div class="ad-hd-a">'+actions+'</div>':'')+'</header>'; }

  /* ---------- Overview ---------- */
  function needs(){ var out=[];
    S.ws.forEach(function(w){ if(w.status==='published'&&!w.hidden&&stage(w)==='rec') out.push({t:'Add the recording of “'+w.title+'”',s:'It happened on '+fd(w.date,{wd:1})+'. Members who open it see “Recording coming soon”.',a:'Add the recording',h:'#w/'+w.id,j:'sec-after',c:'tom'}); });
    var drafts=S.ws.filter(function(w){ return w.status==='draft'; }), open=S.ws.filter(function(w){ var s=stage(w); return s==='open'||s==='live'; });
    drafts.forEach(function(w){ var m=missing(w); out.push({t:'Finish the '+(w.title?'“'+w.title+'”':(w.cohort||'new'))+' draft',s:(open.length?'':'Nothing is open for sign-ups until you publish it. ')+(m.length?pl(m.length,'thing')+' left: '+m.map(function(x){ return x[1]; }).join(', ')+'.':'It’s ready to publish.'),a:m.length?'Finish the draft':'Publish it',h:'#w/'+w.id,c:'sun'}); });
    open.forEach(function(w){ if(stage(w)==='open'&&w.cap>=1&&!spotsLeft(w)) out.push({t:'Every spot is taken for “'+w.title+'”',s:'The page says “No spots left”, so nobody else can sign up. If there’s room for more people, add more spots.',a:'Change the spots',h:'#w/'+w.id,j:'w-cap',c:'sun'}); });
    if(!drafts.length&&!open.length) out.push({t:'Nothing is open for sign-ups',s:'Members see “The next workshop is coming soon”.',a:'Start the next workshop',h:'#w/new',c:'sun'});
    return out; }
  /* charts: one colour (grape), thin marks, the number on hover or focus */
  function spark(pts){ var mx=Math.max.apply(null,pts.map(function(p){ return p.v; }).concat([1]));
    return '<div class="ad-sp">'+pts.map(function(p){
      return '<span class="ad-sp-s" tabindex="0" role="img" aria-label="'+esc(p.t)+'" data-tip="'+esc(p.t)+'"><i'+(p.v?' style="height:'+Math.max(6,p.v/mx*100).toFixed(1)+'%"':' class="z"')+'></i></span>'; }).join('')+'</div>'; }
  function meter(r,t){ return '<span class="ad-mt" role="img" aria-label="'+esc(t)+'" data-tip="'+esc(t)+'"><i style="width:'+Math.round(Math.min(1,r)*100)+'%"></i></span>'; }
  var tip=null;
  function tipOn(e){ var t=e.target.closest&&e.target.closest('[data-tip]'); if(!t||!view.contains(t)) return;
    if(!tip){ tip=document.createElement('div'); tip.className='ad-tip'; tip.setAttribute('aria-hidden','true'); root.appendChild(tip); offs.push(function(){ tip&&tip.remove(); }); }
    tip.textContent=t.getAttribute('data-tip'); tip.classList.add('on'); var r=t.getBoundingClientRect(), w=tip.offsetWidth;
    tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px'; tip.style.top=(r.top-tip.offsetHeight-8)+'px'; }
  function tipOff(){ if(tip) tip.classList.remove('on'); }
  view.addEventListener('pointerover',tipOn); view.addEventListener('focusin',tipOn);
  view.addEventListener('pointerout',tipOff); view.addEventListener('focusout',tipOff); addEventListener('scroll',tipOff,{passive:true});

  var CLEAN={vivin:1,vineet:1,vishal:1,nikhil:1};
  /* workshop cover: the picture the admin uploads under “Cover”. It's what the site shows on the workshop's card,
     so every list here shows the same picture. Until one is uploaded, an empty spot says so. */
  function thumb(w,c){ var p=w.pic, src=p&&(p.thumb||p.src);
    return '<span class="ad-tn'+(c?' '+c:'')+'" aria-hidden="true"><span class="ad-tn-i">'+(src?'<img class="ad-tn-cv" src="'+src+'" alt="" loading="lazy">':
      '<span class="ad-tn-0">'+ic('img')+'<b>'+(p?esc(p.name):'No cover yet')+'</b></span>')+'</span></span>'; }

  /* read from the top: what needs you, the next workshop, the numbers, past workshops, who joined, who signs up */
  function overview(){
    var hr=+new Date(NOW).toLocaleString('en-GB',{hour:'numeric',hour12:false,timeZone:'Asia/Kolkata'}), hi=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
    var n=needs(), M=D.members.length;
    var newMs=D.members.filter(function(m){ return days(m.joined,TODAY)<7&&days(m.joined,TODAY)>=0; }).sort(function(a,b){ return a.joined<b.joined?1:-1; });
    var pub=S.ws.filter(function(w){ return w.status==='published'; }).sort(function(a,b){ return a.date<b.date?-1:1; });
    var past=pub.filter(happened), allRegs=0, cnt={};
    pub.forEach(function(w){ allRegs+=w.regs.length; w.regs.forEach(function(r){ cnt[r.m]=(cnt[r.m]||0)+1; }); });
    var whoIds=Object.keys(cnt).filter(function(id){ return MEM[id]; }), again=whoIds.filter(function(id){ return cnt[id]>1; }).length;
    var ahead=S.ws.filter(function(w){ return w.status!=='cancelled'&&!happened(w); }).sort(function(a,b){ var sa=stage(a)==='live'?0:1, sb=stage(b)==='live'?0:1; if(sa!==sb) return sa-sb; return (a.date||'9')<(b.date||'9')?-1:1; });
    var nextW=ahead[0], later=ahead.slice(1);
    function when(d){ var k=days(TODAY,d); return k<0?pl(-k,'day')+' ago':k===0?'Today':k===1?'Tomorrow':'In '+k+' days'; }
    function pc(a,b){ return b?Math.round(a/b*100):0; }
    function left(w){ var m=missing(w); return m.length?pl(m.length,'thing')+' left to publish':'Ready to publish'; }

    var h=head(hi+', <span class="it">'+esc(meName)+'.</span>',fd(TODAY,{wd:1,long:1})+(n.length?' · '+pl(n.length,'thing needs','things need')+' you':''),'<a class="btn b-ink ad-btn" href="#w/new">New workshop<span class="ar">'+ic('plus')+'</span></a>');
    h+='<div class="ad-ov">';

    /* 1 · what needs you */
    h+='<section class="ad-card ad-nd" aria-labelledby="ndH"><div class="ad-sh"><h2 id="ndH">Needs you</h2>'+(n.length?'<span class="ad-cnt">'+n.length+'</span>':'')+'</div>'+
      (n.length?'<ul class="ad-nd-l">'+n.map(function(x){ return '<li><i class="ad-dot ad-dot-'+x.c+'" aria-hidden="true"></i><div><p class="ad-nt">'+esc(x.t)+'</p><p class="ad-ns">'+esc(x.s)+'</p><a class="ad-go" href="'+x.h+'"'+(x.j?' data-j="'+x.j+'"':'')+'>'+x.a+ic('arr')+'</a></div></li>'; }).join('')+'</ul>'
        :'<p class="ad-nd-0">'+ic('check')+'Nothing needs you right now.</p>')+'</section>';

    /* 2 · the next workshop: one card, its picture, when it is, and what to do about it */
    h+='<section class="ad-card ad-nx" aria-labelledby="nxH"><div class="ad-sh"><h2 id="nxH">'+(nextW&&stage(nextW)==='live'?'Happening now':'Next workshop')+'</h2><a class="ad-go" href="#workshops">All workshops'+ic('arr')+'</a></div>';
    if(!nextW){
      h+='<div class="ad-nx-g ad-nx-0"><a class="ad-nx-th ad-tn-new" href="#w/new"><span>'+ic('plus')+'</span></a><div class="ad-nx-i"><p class="ad-nx-t">Nothing planned yet</p>'+
        '<p class="ad-ns">Members see “The next workshop is coming soon” on the site. Start a draft when you have a topic. Only admins see a draft until you publish it.</p>'+
        '<div class="ad-wk-a"><a class="btn b-ink ad-save" href="#w/new">Start the next workshop</a></div></div></div>';
    } else {
      var st=stage(nextW), m=missing(nextW), miss={}; m.forEach(function(x){ miss[x[0]]=x[1]; });
      h+='<div class="ad-nx-g"><a class="ad-nx-th" href="#w/'+nextW.id+'" aria-label="Open '+esc(nextW.title||'the draft')+'">'+thumb(nextW)+'</a>'+
        '<div class="ad-nx-i"><p class="ad-kick">'+esc(nextW.cohort||'New')+'</p><p class="ad-nx-t">'+esc(nextW.title||'Untitled workshop')+'</p>'+
        '<p class="ad-ns">'+(nextW.hosts.length?'With '+hostNames(nextW.hosts):'Nobody picked to teach yet')+'</p>'+
        '<p class="ad-nx-d">'+(nextW.date?'<b>'+fd(nextW.date,{wd:1})+'</b><span>'+(nextW.time?ft(nextW.time)+' IST · ':'')+(st==='live'?'Happening now':when(nextW.date))+'</span>':'<b>No date yet</b>')+'</p>'+
        stHTML(nextW)+'</div><div class="ad-nx-s">';
      if(st==='draft'){
        var items=CHECK.map(function(x){ return [x[0],miss[x[0]]||x[1],!miss[x[0]]]; }).sort(function(a,b){ return (a[2]?1:0)-(b[2]?1:0); });
        h+='<p class="ad-lt-n"><b>'+(CHECK.length-m.length)+'</b>of '+CHECK.length+' ready to publish</p>'+
          '<span class="ad-seg" role="img" aria-label="'+(CHECK.length-m.length)+' of '+CHECK.length+' ready">'+CHECK.map(function(x,i){ return '<i'+(i<CHECK.length-m.length?' class="on"':'')+'></i>'; }).join('')+'</span>'+
          '<ul class="ad-ck">'+items.map(function(x){ return '<li'+(x[2]?' class="ok"':'')+'>'+(x[2]?ic('check'):'<i aria-hidden="true"></i>')+'<span>'+esc(x[1])+(x[2]?'':'<span class="sr"> (still to add)</span>')+'</span></li>'; }).join('')+'</ul>'+
          '<p class="ad-ns">It’s a draft, so it isn’t on the site and nobody can sign up yet.</p>'+
          '<div class="ad-wk-a"><a class="btn b-ink ad-save" href="#w/'+nextW.id+'">'+(m.length?'Finish the draft':'Open and publish')+'</a></div>';
      } else {
        var wk=nextW.regs.filter(function(r){ return days(r.at,TODAY)<7; }).length, prev=past[past.length-1], pace='', pts=[];
        if(prev&&nextW.date&&st==='open'){ var dl=days(TODAY,nextW.date), had=prev.regs.filter(function(r){ return days(r.at,prev.date)>=dl; }).length; pace=esc(prev.cohort)+' had '+had+' at this point, '+pl(dl,'day')+' before.'; }
        for(var i=13;i>=0;i--){ var d=D.addDays(TODAY,-i), c3=nextW.regs.filter(function(r){ return r.at===d; }).length; pts.push({v:c3,t:fd(d,{wd:1})+': '+(c3?pl(c3,'sign-up'):'no sign-ups')}); }
        h+='<p class="ad-lt-n"><b>'+nextW.regs.length+'</b>signed up so far</p>'+(nextW.cap>=1&&st!=='live'?'<p class="ad-ns'+(spotsLeft(nextW)?'':' ad-warn')+'">'+esc(spotsTxt(nextW))+'.</p>':'')+
          '<p class="ad-ns">'+(nextW.regs.length?(st==='live'?'It started at '+ft(nextW.time)+'.':(wk?'<b class="ad-up">+'+wk+'</b> in the last 7 days.':'None in the last 7 days.'))+(pace?' '+pace:''):'Nobody yet. Share the link in the WhatsApp community to get the first sign-ups.')+'</p>'+
          (nextW.hidden?'<p class="ad-ns ad-warn">It’s hidden from the site. Only people with the link can sign up.</p>':'')+
          (nextW.regs.length?'<div class="ad-lt-sp"><p class="ad-h3">Sign-ups each day <span>Last 14 days</span></p>'+spark(pts)+'<p class="ad-kt-x" aria-hidden="true"><span>'+fd(D.addDays(TODAY,-13))+'</span><span>Today</span></p></div>':'')+
          '<div class="ad-wk-a">'+(st==='live'&&nextW.meet?'<a class="btn b-ink ad-save" href="'+esc(/^https?:/.test(nextW.meet)?nextW.meet:'https://'+nextW.meet)+'" target="_blank" rel="noopener">Open the Meet</a><a class="tl" href="#w/'+nextW.id+'/people">See who signed up</a>'
            :'<a class="btn b-ink ad-save" href="#w/'+nextW.id+'/people">See who signed up</a><button type="button" class="tl" data-act="copylink" data-w="'+nextW.id+'">'+ic('copy')+'Copy the link</button>')+'</div>';
      }
      h+='</div></div>';
      if(later.length) h+='<div class="ad-nx-m"><p class="ad-h3">Also coming up</p><ul>'+later.slice(0,3).map(function(w){ var s=stage(w);
        return '<li><a class="ad-pr ad-pr-s" href="#w/'+w.id+'">'+thumb(w,'ad-tn-xs')+'<div class="ad-pr-t"><p class="ad-kick">'+esc(w.cohort||'New')+' · '+(w.date?fd(w.date,{wd:1}):'No date yet')+'</p><p class="ad-pr-h">'+esc(w.title||'Untitled workshop')+'</p></div>'+
          '<div class="ad-pr-n">'+stHTML(w)+'<p class="ad-ns">'+(s==='draft'?left(w):pl(w.regs.length,'sign-up'))+'</p></div></a></li>'; }).join('')+'</ul>'+
        (later.length>3?'<a class="ad-go" href="#workshops">'+(later.length-3)+' more'+ic('arr')+'</a>':'')+'</div>';
    }
    h+='</section>';

    /* 3 · the numbers, each with its shape */
    var wks=[]; for(var k=11;k>=0;k--){ var from=D.addDays(TODAY,-(7*k+6)), c=D.members.filter(function(mm){ var dd=days(mm.joined,TODAY); return dd>=7*k&&dd<7*k+7; }).length;
      wks.push({v:c,t:(k?'Week from '+fd(from):'Last 7 days')+': '+(c?pl(c,'person','people')+' joined':'nobody joined')}); }
    function tile(l,v,sub,viz){ return '<div class="ad-card ad-kt"><p class="ad-kt-l">'+l+'</p><p class="ad-kt-v">'+v+'</p><p class="ad-kt-s">'+sub+'</p>'+(viz?'<div class="ad-kt-z">'+viz+'</div>':'')+'</div>'; }
    function ends(a,b){ return '<p class="ad-kt-x" aria-hidden="true"><span>'+a+'</span>'+(b?'<span>'+b+'</span>':'')+'</p>'; }
    h+='<section class="ad-kpis" aria-label="Numbers so far">'+
      tile('Members',M,M?(newMs.length?'<b>+'+newMs.length+'</b>':'None new')+' in the last 7 days':'Nobody has joined yet',M?spark(wks)+ends('12 weeks ago','This week'):'')+
      tile('Sign-ups',allRegs,pub.length?'Across '+pl(pub.length,'published workshop'):'Nothing published yet',pub.length?spark(pub.map(function(w){ return {v:w.regs.length,t:(w.cohort||'Workshop')+', '+fd(w.date)+': '+pl(w.regs.length,'sign-up')}; }))+ends(esc(pub[0].cohort||''),pub.length>1?esc(pub[pub.length-1].cohort||''):''):'')+
      tile('Members who signed up',whoIds.length,M?pc(whoIds.length,M)+'% of all '+M+' members':'No members yet',M?meter(whoIds.length/M,whoIds.length+' of '+M+' members signed up for a workshop')+ends('0',M):'')+
      tile('Signed up again',again,whoIds.length?pc(again,whoIds.length)+'% of them, for more than one workshop':'Shows once people sign up',whoIds.length?meter(again/whoIds.length,again+' of '+whoIds.length+' signed up for more than one workshop')+ends('0',whoIds.length):'')+
      '</section>';

    /* 4 · past workshops: the latest two as covers, each with its sign-ups on one scale (the most so far is the full bar) */
    var pw=past.slice().reverse(), top=Math.max.apply(null,pw.map(function(w){ return w.regs.length; }).concat([1])), best=pw.filter(function(w){ return w.regs.length===top; })[0], show=pw.slice(0,2);
    h+='<section class="ad-card ad-pw" aria-labelledby="pwH"><div class="ad-sh"><h2 id="pwH">Past workshops</h2>'+(pw.length?'<a class="ad-go" href="#workshops" data-wf="past">'+(pw.length>2?'All '+pw.length:'All workshops')+ic('arr')+'</a>':'')+'</div>'+
      (pw.length?'<ul class="ad-pcs ad-pcs-'+show.length+'">'+show.map(function(w){ var rec=stage(w)==='rec', n=w.regs.length;
        return '<li><a class="ad-pc" href="#w/'+w.id+'"'+(rec?' data-j="sec-after"':'')+'>'+thumb(w)+
          '<span class="ad-pc-b"><span class="ad-kick">'+esc(w.cohort)+' · '+fd(w.date,{wd:1})+'</span><span class="sr">'+esc(w.title)+'. </span>'+
          '<span class="ad-pc-v"><b>'+n+'</b>signed up'+(pw.length>1&&w===best&&n?'<em>the most so far</em>':'')+'</span>'+
          '<span class="ad-lt-b" aria-hidden="true"><i style="width:'+(n/top*100).toFixed(1)+'%"></i></span>'+
          '<span class="ad-pc-s">'+stHTML(w)+(rec?'<span class="ad-pc-do">Add it'+ic('arr')+'</span>':'')+'</span></span></a></li>'; }).join('')+'</ul>'+
        (pw.length>2&&show.indexOf(best)<0?'<p class="ad-pw-k">The full bar is the most so far: '+pl(top,'sign-up')+', for '+esc(best.cohort)+' on '+fd(best.date)+'.</p>':pw.length>1?'<p class="ad-pw-k">The full bar is the most sign-ups so far.</p>':'')
        :'<div class="ad-empty-b"><p class="ad-nt">No workshop has happened yet</p><p class="ad-ns">After the first one, you’ll see how many people signed up for each workshop here.</p></div>')+'</section>';

    /* 5 · who joined */
    var list=(newMs.length?newMs:D.members.slice().sort(function(a,b){ return a.joined<b.joined?1:-1; })).slice(0,4);
    h+='<section class="ad-card ad-nm" aria-labelledby="nmH"><div class="ad-sh"><h2 id="nmH">New members</h2><span class="ad-wk-when">'+(newMs.length?pl(newMs.length,'person','people')+' this week':M?'None this week':'')+'</span></div>'+
      (M?(newMs.length?'':'<p class="ad-ns ad-nm-m0">Nobody joined in the last 7 days. These are the latest.</p>')+
        '<ul class="ad-mini">'+list.map(function(mm){ return '<li><button type="button" class="ad-mrow" data-m="'+mm.id+'">'+av(mm.name)+'<div><p><b>'+esc(mm.name)+'</b></p><p class="ad-ns">'+esc(stageText(mm))+'</p></div><span class="ad-ns">'+ago(mm.joined)+'</span></button></li>'; }).join('')+'</ul>'+
        (newMs.length>4?'<p class="ad-ns ad-nm-m">and '+(newMs.length-4)+' more this week</p>':'')+'<a class="ad-go" href="#members">All '+M+' members'+ic('arr')+'</a>'
        :'<div class="ad-empty-b"><p class="ad-nt">Nobody has joined yet</p><p class="ad-ns">People become members when they sign in on the site for the first time.</p></div>')+'</section>';

    /* 6 · who signs up: what they do as one bar split in four, what they want to be as a ranked list */
    var byS={}, byW={}; whoIds.forEach(function(id){ var mm=MEM[id]; byS[mm.stage]=(byS[mm.stage]||0)+1; var pk=mm.place||'Didn’t say'; byW[pk]=(byW[pk]||0)+1; });
    var sRows=STAGES.filter(function(x){ return byS[x[0]]; }).sort(function(a,b){ return byS[b[0]]-byS[a[0]]; });
    var wK=Object.keys(byW).sort(function(a,b){ return byW[b]-byW[a]; }), wRows=wK.slice(0,5).map(function(k){ return [k,byW[k]]; });
    if(wK.length>5){ var rest=wK.slice(5).reduce(function(a,k){ return a+byW[k]; },0); wRows.push(['Something else',rest]); }
    var N=whoIds.length, wTop=Math.max.apply(null,wRows.map(function(r){ return r[1]; }).concat([1]));
    var SAY={Student:'students',Fresher:'freshers',Working:'working professionals'};
    h+='<section class="ad-card ad-au" aria-labelledby="auH"><div class="ad-sh"><h2 id="auH">Who signs up</h2><span class="ad-wk-when">'+(N?pl(N,'person','people'):'')+'</span></div>';
    if(N){
      h+='<p class="ad-au-lead">'+(sRows.length?'The biggest group is <b>'+SAY[sRows[0][0]]+'</b> ('+pc(byS[sRows[0][0]],N)+'%). ':'')+'Most come from <b>'+esc(wRows[0][0])+'</b> ('+pc(wRows[0][1],N)+'%).</p>'+
        '<div class="ad-au-g"><div><p class="ad-h3">What they do</p>'+
        '<div class="ad-stk">'+sRows.map(function(x){ var v=byS[x[0]]; return '<span tabindex="0" role="img" style="flex:'+v+';--b:'+x[2]+'" aria-label="'+esc(x[1])+': '+v+'" data-tip="'+esc(x[1])+': '+pl(v,'person','people')+', '+pc(v,N)+'%"></span>'; }).join('')+'</div>'+
        '<ul class="ad-stk-k">'+sRows.map(function(x){ var v=byS[x[0]]; return '<li><i style="--b:'+x[2]+'" aria-hidden="true"></i><span>'+esc(x[1])+'</span><b>'+v+'</b><em>'+pc(v,N)+'%</em></li>'; }).join('')+'</ul></div>'+
        '<div><p class="ad-h3">Where they study or work</p><ul class="ad-rb">'+wRows.map(function(r){ return '<li><span>'+esc(r[0])+'</span><span class="ad-rb-b" aria-hidden="true"><i style="width:'+(r[1]/wTop*100).toFixed(1)+'%"></i></span><b>'+r[1]+'</b><em>'+pc(r[1],N)+'%</em></li>'; }).join('')+'</ul></div></div>'+
        '<p class="ad-au-k">Counts each person once, across every workshop they signed up for.</p>';
    } else h+='<div class="ad-empty-b"><p class="ad-nt">Nobody has signed up yet</p><p class="ad-ns">Once people sign up for a workshop, you’ll see what they do and where they study or work here.</p></div>';
    h+='</section></div>';
    view.innerHTML=h;
    H.click=function(e){ var f=e.target.closest('[data-wf]'); if(f){ wF=f.getAttribute('data-wf'); wq=''; return; } var b=e.target.closest('[data-m],[data-act]'); if(!b) return;
      if(b.hasAttribute('data-m')){ memberDrawer(b.getAttribute('data-m')); return; }
      if(b.getAttribute('data-act')==='copylink'){ var w=W(b.getAttribute('data-w')); if(w) copy('https://'+SITE+w.slug,'Copied the link'); } };
  }
  /* the sign-up asks what they do (Student, Fresher or Working professional) and their college or company. Nothing else. */
  /* older accounts may not have answered yet: say what's known */
  function stageText(m){ var p=m.place; return m.stage==='Student'?(p?'Student at '+p:'Student'):m.stage==='Fresher'?(p?'Fresher from '+p:'Fresher'):m.stage==='Working'?(p==='Freelance'?'Freelance':p?'Works at '+p:'Working professional'):(p||'Hasn’t said what they do yet'); }
  var STAGES=[['Student','Students','var(--lilac)'],['Fresher','Freshers','var(--sun)'],['Working','Working professionals','var(--mint)']];

  /* ---------- Workshops list ---------- */
  var wF='all', wq='';
  function workshops(){
    var all=S.ws.slice().sort(sortWs), cnt={all:all.length,draft:0,open:0,past:0};
    all.forEach(function(w){ var s=stage(w); if(s==='draft') cnt.draft++; else if(s==='open'||s==='live') cnt.open++; else cnt.past++; });
    var F=[['all','All'],['draft','Drafts'],['open','Open'],['past','Past']];
    var h=head('Workshops','',('<a class="btn b-ink ad-btn" href="#w/new">New workshop<span class="ar">'+ic('plus')+'</span></a>'));
    if(!all.length){ view.innerHTML=h+'<div class="ad-card ad-none ad-none-b"><p class="ad-nt">No workshops yet</p><p>Start with a draft. Only admins can see a draft until you publish it.</p><div class="ad-wk-a"><a class="btn b-ink ad-save" href="#w/new">Start the first workshop</a></div></div>'; return; }
    h+='<div class="ad-wl-h"><div class="ad-tabs" role="tablist" aria-label="Show">'+F.map(function(f){ return '<button type="button" role="tab" aria-selected="'+(wF===f[0])+'" data-f="'+f[0]+'">'+f[1]+' <span>'+cnt[f[0]]+'</span></button>'; }).join('')+'</div>'+
      '<label class="ad-srch ad-wl-q">'+ic('search')+'<span class="sr">Search workshops</span><input class="ad-in" id="wq" type="search" placeholder="Search by title, cohort or who taught it" value="'+esc(wq)+'" autocomplete="off"></label></div>'+
      '<p class="sr" id="wqN" aria-live="polite"></p><div id="wList"></div>';
    h+='<p class="ad-foot">A draft can be deleted. A workshop that has already happened can’t be deleted, because members’ history links to it. You can hide it from the site instead.</p>';
    view.innerHTML=h; drawWs(all);
    H.click=function(e){ var b=e.target.closest('[data-f]'); if(b){ wF=b.getAttribute('data-f'); workshops(); var t=view.querySelector('[data-f="'+wF+'"]'); if(t) t.focus(); return; }
      if(e.target.closest('[data-act="wclear"]')){ wq=''; wF='all'; workshops(); var q=$('#wq'); if(q) q.focus(); } };
    H.input=function(e){ if(e.target.id==='wq'){ wq=e.target.value; drawWs(all); } };
    H.keydown=tabKeys;
  }
  function drawWs(all){ var q=wq.trim().toLowerCase();
    var list=all.filter(function(w){ var s=stage(w);
      return (wF==='all'||(wF==='draft'&&s==='draft')||(wF==='open'&&(s==='open'||s==='live'))||(wF==='past'&&(s==='rec'||s==='done'||s==='cancelled')))&&
        (!q||(w.title+' '+w.cohort+' '+w.hosts.map(function(k){ return T(k).name; }).join(' ')).toLowerCase().indexOf(q)>-1); });
    $('#wqN').textContent=q?pl(list.length,'workshop')+' found':'';
    $('#wList').innerHTML=list.length?'<ul class="ad-wl">'+list.map(function(w){ var s=stage(w);
      return '<li><a class="ad-card ad-wr" href="#w/'+w.id+'">'+thumb(w,'ad-tn-s')+'<div class="ad-wr-t"><p class="ad-kick">'+esc(w.cohort||'')+(w.date?' · '+fd(w.date,{wd:1})+(w.time?' · '+ft(w.time):''):' · No date yet')+'</p><h2>'+esc(w.title||'Untitled workshop')+'</h2><p class="ad-ns">'+(w.hosts.length?'With '+hostNames(w.hosts):'No hosts yet')+'</p></div>'+
        '<div class="ad-wr-s">'+stHTML(w)+'<p class="ad-ns">'+(s==='draft'?(function(m){ return m.length?pl(m.length,'thing')+' left to publish':'Ready to publish'; })(missing(w)):pl(w.regs.length,'sign-up'))+'</p></div>'+ic('chev','ad-wr-c')+'</a></li>'; }).join('')+'</ul>'
      :q?'<div class="ad-empty-b"><p class="ad-nt">Nothing matches “'+esc(wq.trim())+'”'+(wF==='all'?'':' in '+({draft:'drafts',open:'open workshops',past:'past workshops'})[wF])+'</p><p class="ad-ns">Search by a word from the title, the cohort number, like 03, or the name of someone who taught it.</p><div class="ad-wk-a"><button type="button" class="tl" data-act="wclear">Show all workshops</button></div></div>'
      :'<div class="ad-card ad-none"><p>'+({draft:'No drafts. A new workshop starts as a draft that only admins can see.',open:'Nothing is open for sign-ups. Publish a draft to open sign-ups.',past:'No past workshops yet.',all:'No workshops yet.'})[wF]+'</p></div>'; }
  function tabKeys(e){ var t=e.target; if(t.getAttribute('role')!=='tab'||(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')) return; var all=$$('[role="tab"]',t.parentNode), i=all.indexOf(t);
    var n=all[(i+(e.key==='ArrowRight'?1:all.length-1))%all.length]; n.focus(); n.click(); e.preventDefault(); }

  /* ---------- Workshop editor ---------- */
  var E=null;
  var WL={cohort:'cohort name',title:'title',it:'italic words',slug:'page address',summary:'what it’s about',date:'date',time:'start time',mins:'length',cap:'spots',meet:'Meet link',dial:'dial-in',pin:'PIN',hosts:'hosts',
    get:'what it covers',line:'cover line',poster:'title line breaks',pic:'cover',mailPic:'email picture',
    yt:'recording',chapters:'chapters',files:'kit files',quotes:'testimonials',hidden:'visibility',status:'status',ann:'announcement'};
  function blank(){ var n=S.ws.reduce(function(a,w){ var m=/(\d+)/.exec(w.cohort||''); return Math.max(a,m?+m[1]:0); },0)+1;
    return {id:'new',cohort:'Cohort '+(n<10?'0':'')+n,status:'draft',title:'',it:'',line:'',poster:'',slug:'',summary:'',date:'',time:'19:00',mins:120,cap:100,hosts:[],get:[''],meet:'',dial:'',pin:'',pic:null,mailPic:null,yt:'',chapters:[],files:[],quotes:[],hidden:false,regs:[],trash:[],mails:[]}; }
  function edChanged(){ if(!E) return []; var b=JSON.parse(E.base), w=E.w, out=[]; Object.keys(WL).forEach(function(k){ if(k!=='status'&&JSON.stringify(b[k])!==JSON.stringify(w[k])) out.push(WL[k]); }); return out; }
  function editor(id,tab){
    if(id!=='new'&&!W(id)){ view.innerHTML=head('Workshop not found')+'<div class="ad-card ad-none"><p>This workshop was deleted or the link is wrong. <a href="#workshops">All workshops</a></p></div>'; return; }
    if(!E||E.id!==id){ var w=id==='new'?blank():clone(W(id)); E={id:id,w:w,base:JSON.stringify(w),isNew:id==='new',yt:w.yt?'https://youtu.be/'+w.yt:'',slugHand:!!w.slug&&w.slug!==slugify(w.title)}; }
    form={what:E.w.title?'“'+E.w.title+'”':'this workshop',wid:id,changed:edChanged,save:function(){ edSave(); },revert:function(){ E=null; route(); }};
    renderEd(tab==='people'||tab==='preview'?tab:'');
  }
  function renderEd(tab){ var w=E.w, sy=scrollY;
    var top='<div class="ad-ed-top"><a class="ad-back" href="#workshops">'+ic('back')+'All workshops</a><h1 id="edH">'+esc(w.title||(E.isNew?'New workshop':'Untitled workshop'))+'</h1>'+
      '<p class="ad-ns ad-ed-meta"><span>'+esc(w.cohort)+'</span>'+stHTML(w)+'</p>'+
      '<nav class="ad-tabs ad-tabs-l" aria-label="Workshop"><a href="#w/'+w.id+'"'+(tab?'':' aria-current="page"')+'>Details</a><a href="#w/'+w.id+'/preview"'+(tab==='preview'?' aria-current="page"':'')+'>Preview</a>'+
      (E.isNew||w.status==='draft'?'':'<a href="#w/'+w.id+'/people"'+(tab==='people'?' aria-current="page"':'')+'>Sign-ups <span>'+w.regs.length+'</span></a>')+'</nav></div>';
    if(tab==='people'){ view.innerHTML=top+regsHTML(w); H=regsH(w); return; }
    if(tab==='preview'){ view.innerHTML=top+pvHTML(w); H=pvH(w); return; }
    view.innerHTML=top+'<div class="ad-ed"><div class="ad-ed-f">'+edBody(w)+'</div><aside class="ad-ed-s" id="edSide" aria-label="Status">'+sideHTML(w)+'</aside></div>';
    H=edH; $$('.ad-ta',view).forEach(grow); if(sy&&!tab) scrollTo(0,sy);
  }
  function card(id,title,sub,body){ return '<section class="ad-card ad-sec" id="'+id+'"><div class="ad-sec-hd"><h2>'+title+'</h2>'+(sub?'<p class="ad-help">'+sub+'</p>':'')+'</div>'+body+'</section>'; }
  function fld(id,label,input,help,opt){ return '<div class="ad-f" id="w-'+id+'"><label class="ad-lb" for="f-'+id+'">'+label+(opt?' <span class="ad-opt">Optional</span>':'')+'</label>'+input+(help?'<p class="ad-help">'+help+'</p>':'')+'<p class="ad-msg" id="m-'+id+'" role="alert"></p></div>'; }
  function inp(id,k,v,a){ return '<input class="ad-in" id="f-'+id+'" data-k="'+k+'" value="'+esc(v)+'" '+(a||'')+'>'; }
  function tar(id,k,v,a){ return '<textarea class="ad-in ad-ta" id="f-'+id+'" data-k="'+k+'" rows="2" '+(a||'')+'>'+esc(v)+'</textarea>'; }
  function grow(t){ t.style.height='auto'; t.style.height=(t.scrollHeight+3)+'px'; }
  function listEd(k,arr,kind,add,ph){ var para=kind==='para';
    return '<ol class="ad-ls" data-l="'+k+'">'+arr.map(function(v,i){ return '<li>'+(para?'<textarea class="ad-in ad-ta" rows="2"':'<input class="ad-in"')+' id="l-'+k+'-'+i+'" data-list="'+k+'" data-i="'+i+'" aria-label="'+esc(add.replace('Add a','').replace('Add ','').trim())+' '+(i+1)+'" placeholder="'+esc(ph||'')+'"'+(para?'>'+esc(v)+'</textarea>':' value="'+esc(v)+'">')+
      '<div class="ad-ls-b">'+(i?'<button type="button" class="ad-ib" data-act="up" data-l="'+k+'" data-i="'+i+'" aria-label="Move up">'+ic('up')+'</button>':'')+'<button type="button" class="ad-ib" data-act="rm" data-l="'+k+'" data-i="'+i+'" aria-label="Remove">'+ic('x')+'</button></div></li>'; }).join('')+'</ol>'+
      '<button type="button" class="ad-add" data-act="add" data-l="'+k+'">'+ic('plus')+add+'</button>'; }
  var TIMES=[]; for(var hh=7;hh<=22;hh++){ TIMES.push((hh<10?'0':'')+hh+':00'); if(hh<22) TIMES.push((hh<10?'0':'')+hh+':30'); }
  var LENS=[[45,'45 minutes'],[60,'1 hour'],[90,'1 hour 30 minutes'],[120,'2 hours'],[150,'2 hours 30 minutes'],[180,'3 hours']];
  var COLORS=[['#FFC83D','Sun'],['#B9AAFF','Lilac'],['#2BD99F','Mint'],['#FF5A36','Tomato']];
  function sel(id,k,opts,v,dis){ return '<select class="ad-in" id="f-'+id+'" data-k="'+k+'"'+(dis?' disabled':'')+'>'+opts.map(function(o){ return '<option value="'+o[0]+'"'+(String(o[0])===String(v)?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select>'; }
  function dpBtn(id,v,dis,ph){ return '<div class="ad-dp"><button type="button" class="ad-in ad-dpb" id="f-'+id+'" data-dp="'+id+'"'+(dis?' disabled':'')+' aria-haspopup="dialog">'+(v?'<span>'+fd(v,{wd:1,y:1})+'</span>':'<span class="ad-phd">'+(ph||'Pick a date')+'</span>')+ic('cal')+'</button></div>'; }
  function drop(id,f,kind,help){ var img=kind==='img';
    return '<div class="ad-drop'+(f?' ad-has':'')+'" data-drop="'+id+'">'+(f?(img?(f.thumb||f.src?'<img class="ad-th" src="'+(f.thumb||f.src)+'" alt="">':'<i class="ad-th ad-th-i">'+ic('img')+'</i>'):'<i class="ad-th ad-th-i">'+ic('file')+'</i>')+
        '<div class="ad-drop-t"><p class="ad-nt">'+esc(f.name)+'</p><p class="ad-ns">'+(f.up?'Uploading…':f.size?size(f.size):'Uploaded')+'</p></div><div class="ad-drop-a"><label class="tl" for="u-'+id+'" tabindex="0" role="button">Replace</label><button type="button" class="tl" data-act="unfile" data-u="'+id+'">Remove</button></div>'
      :'<label class="ad-drop-z" for="u-'+id+'" tabindex="0" role="button">'+ic(img?'img':'upl')+'<span><b>Drop '+(img?'a picture':'a PDF')+' here</b> or <u>choose a file</u></span><span class="ad-ns">'+help+'</span></label>')+
      '<input type="file" class="sr" id="u-'+id+'" data-u="'+id+'" accept="'+(img?'image/jpeg,image/png,image/webp':'application/pdf')+'" tabindex="-1"><p class="ad-msg" id="m-u-'+id+'" role="alert"></p></div>'; }

  function edBody(w){ var past=happened(w), pub=w.status!=='draft', words=w.title.trim()?w.title.trim().split(/\s+/):[], itN=w.it?w.it.trim().split(/\s+/).length:0;
    var h='<div class="ad-phase" aria-hidden="true"><span>Before the workshop</span></div>';
    /* 1 · the basics */
    h+=card('sec-basics','The basics','',
      fld('title','Title',inp('title','title',w.title,'placeholder="Write case studies people finish reading" maxlength="80" autocomplete="off"'))+
      '<div class="ad-f" id="w-it"><p class="ad-lb" id="itL">Words in italic</p><div class="ad-itw" role="group" aria-labelledby="itL" id="itw">'+itWords(words,itN)+'</div><p class="ad-help">Tap the word where the italic starts. The end of the title is set in italic on its page.</p></div>'+
      '<div class="ad-two">'+fld('cohort','Cohort name',inp('cohort','cohort',w.cohort,'placeholder="Cohort 04"'),'Only admins see it. It tells workshops apart here.')+'</div>'+
      fld('summary','What it’s about',tar('summary','summary',w.summary,'maxlength="320" placeholder="Most people skim a case study and move on. Vineet and Vishal show how to write one that people read to the end."'),'<span id="sumN">'+w.summary.length+'</span> of 320 characters. The paragraph under the title on the workshop’s page. Also shown when the link is shared.')+
      fld('slug','Page address','<div class="ad-slug'+(pub?' ad-lockd':'')+'"><span>'+SITE+'</span><input class="ad-in" id="f-slug" data-k="slug" value="'+esc(w.slug)+'" '+(pub?'readonly':'')+' spellcheck="false" autocomplete="off">'+(pub?ic('lock'):'')+'</div>',
        pub?'Fixed after publishing, because people already have the link.':'Made from the title. You can change it until you publish.'));
    /* 2 · when and where */
    h+=card('sec-when','When and where',past?'This workshop has happened, so its date and time are fixed.':'India time (IST).',
      '<div class="ad-three">'+fld('date','Date',dpBtn('date',w.date,past))+fld('time','Starts at',sel('time','time',TIMES.map(function(t){ return [t,ft(t)]; }),w.time,past))+fld('mins','Length',sel('mins','mins',LENS,w.mins,past))+'</div>'+
      fld('meet','Google Meet link',inp('meet','meet',w.meet,'placeholder="https://meet.google.com/abc-defg-hij" inputmode="url" spellcheck="false" autocomplete="off"'),'Sent the day before to people who saved a spot, by email and on WhatsApp. It’s also on their Workshops page on the day.')+
      fld('cap','Spots',inp('cap','cap',w.cap==null?'':w.cap,'type="number" min="1" max="2000" step="1" inputmode="numeric" placeholder="100"'),past?'How many spots there were.':'How many people can save a spot. The page shows how many are left, and says “No spots left” when they’re all taken.')+
      '<div class="ad-two">'+fld('dial','Phone dial-in',inp('dial','dial',w.dial,'placeholder="+1 470-273-8455" inputmode="tel" autocomplete="off"'),'',1)+fld('pin','PIN',inp('pin','pin',w.pin,'placeholder="712 004 381#" autocomplete="off"'),'',1)+'</div><p class="ad-help ad-help-t">Leave the dial-in empty if there isn’t one.</p>');
    /* 3 · who's teaching */
    h+=card('sec-hosts','Who’s teaching','Pick them in the order they should appear. The first person is shown first.',
      '<div class="ad-hosts" id="f-hosts" role="group" aria-label="Who’s teaching">'+S.team.map(function(t){ var i=w.hosts.indexOf(t.key);
        return '<button type="button" class="ad-host" data-host="'+t.key+'" aria-pressed="'+(i>-1)+'">'+photo(t)+'<span class="ad-host-t"><b>'+esc(t.name)+'</b><span>'+esc(t.role)+'</span></span>'+(i>-1?'<i class="ad-host-n" aria-label="Number '+(i+1)+'">'+(i+1)+'</i>':'')+'</button>'; }).join('')+'</div><p class="ad-msg" id="m-hosts" role="alert"></p>');
    /* 4 · the page */
    h+=card('sec-page','What it covers','A few lines. After the workshop, its page lists them under “What we covered”.',
      '<div class="ad-f" id="w-get"><p class="ad-lb sr">What it covers</p>'+listEd('get',w.get,'line','Add a line','Pick three projects and put your best one first')+'</div>');
    /* 5 · cover and pictures */
    h+=card('sec-pics','Cover and pictures','',
      '<div class="ad-f" id="w-pic"><p class="ad-lb">Cover</p>'+drop('pic',w.pic,'img','The picture on the workshop’s card on the site, and when someone shares the link. 16:10 works best, like 1600 × 1000. JPG, PNG or WebP, under 1 MB.')+'</div>'+
      fld('poster','Title on the cards, line by line',tar('poster','poster',w.poster,'rows="3" placeholder="Build a portfolio&#10;that gets you&#10;shortlisted." maxlength="130"'),'Optional. One line per row (up to 4) to choose where the title breaks on the workshop’s cards. Leave it empty to let the site decide.',1)+
      fld('line','Line under the title',inp('line','line',w.line,'placeholder="Not just admired." maxlength="40"'),'A short line after the title on its page.',1)+
      '<div class="ad-f" id="w-mailPic"><p class="ad-lb">Small picture for emails <span class="ad-opt">Optional</span></p>'+drop('mailPic',w.mailPic,'img','Under 1 MB. Goes at the top of the reminder emails.')+'</div>');
    /* 6 · after the workshop: open any time, but set apart so it doesn't mix with the form above */
    var when=w.date?fd(w.date,{wd:1}):'';
    h+='<div class="ad-phase ad-phase-a" aria-hidden="true"><span>After the workshop</span></div>';
    { var id=ytId(E.yt);
      h+='<section class="ad-card ad-sec ad-sec-after" id="sec-after"><div class="ad-sec-hd"><p class="ad-after-k">'+ic('cal')+(past?'Happened on '+when:when?'Fill this in after '+when:'Fill this in after the workshop')+'</p><h2>After the workshop</h2><p class="ad-help">'+
        (past?'The recording, its chapters, the kit and what people said. Members find all of this on the workshop page.':'The recording, its chapters, the kit and what people said. You can start early. Members only see this part once the workshop has happened.')+'</p></div>'+
        fld('yt','YouTube link','<input class="ad-in" id="f-yt" value="'+esc(E.yt)+'" placeholder="https://youtu.be/…" inputmode="url" spellcheck="false" autocomplete="off">',
          '')+'<div id="ytBox">'+ytBox(id)+'</div>'+
        '<div class="ad-f" id="w-ch"><p class="ad-lb">Chapters</p><p class="ad-help ad-help-top">The times people can jump to. Paste them from the YouTube description, or add them one by one.</p>'+chHTML(w)+'</div>'+
        '<div class="ad-f" id="w-files"><p class="ad-lb">Files for the kit</p>'+w.files.map(function(f,i){ return '<div class="ad-kit"><div class="ad-two"><div class="ad-f"><label class="ad-lb ad-lb-s" for="k-t-'+i+'">Title</label><input class="ad-in" id="k-t-'+i+'" data-fl="title" data-i="'+i+'" value="'+esc(f.title)+'" placeholder="Guide"></div><div class="ad-f"><label class="ad-lb ad-lb-s" for="k-l-'+i+'">One-line description</label><input class="ad-in" id="k-l-'+i+'" data-fl="line" data-i="'+i+'" value="'+esc(f.line)+'" placeholder="The steps from the session, written down"></div></div>'+drop('file'+i,f.file,'pdf','PDF, under 20 MB.')+'<button type="button" class="tl ad-kit-x" data-act="rmfile" data-i="'+i+'">Remove this file</button></div>'; }).join('')+
          '<button type="button" class="ad-add" data-act="addfile">'+ic('plus')+'Add a file</button></div>'+
        '<div class="ad-f" id="w-quotes"><p class="ad-lb">Testimonials</p><p class="ad-help ad-help-top">What people who were in this session said.</p>'+w.quotes.map(function(q,i){ return '<div class="ad-q"><textarea class="ad-in ad-ta" rows="2" data-q="text" data-i="'+i+'" aria-label="Quote '+(i+1)+'" placeholder="What they said">'+esc(q.text)+'</textarea><div class="ad-two"><input class="ad-in" data-q="name" data-i="'+i+'" value="'+esc(q.name)+'" aria-label="Name, quote '+(i+1)+'" placeholder="Their name"><input class="ad-in" data-q="who" data-i="'+i+'" value="'+esc(q.who)+'" aria-label="Who they are, quote '+(i+1)+'" placeholder="Student · Cohort 02"></div><button type="button" class="tl ad-kit-x" data-act="rmq" data-i="'+i+'">Remove this quote</button></div>'; }).join('')+
          '<button type="button" class="ad-add" data-act="addq">'+ic('plus')+'Add a testimonial</button></div></section>'; }
    /* 7 · remove or hide */
    var st=stage(w), rm='';
    if(E.isNew) rm='';
    else if(st==='draft') rm='<p>Only admins can see a draft. Deleting it also deletes its pictures.</p><button type="button" class="btn ad-red ad-save" data-act="del">Delete this draft</button>';
    else if(st==='open') rm=w.regs.length?'<p>'+pl(w.regs.length,'person has','people have')+' signed up. If you cancel, they get an email, and the page says it’s cancelled.</p><button type="button" class="btn ad-red ad-save" data-act="cancel">Cancel the workshop</button>':'<p>Nobody has signed up yet, so you can take it off the site and keep it as a draft.</p><button type="button" class="btn b-ink ad-save" data-act="unpub">Move back to drafts</button>';
    else if(st==='cancelled') rm='<p>It’s cancelled. The page says so, and people who signed up got an email.</p>';
    else rm='<p>It has already happened, so it can’t be deleted: members’ history and reports link to it. You can hide it from the list of workshops instead.</p><label class="ad-sw1"><span class="ad-tg"><input type="checkbox" data-hidden'+(w.hidden?' checked':'')+'><i></i></span><span><b>Hide from the site</b><span class="ad-ns">People with the link can still open it.</span></span></label>';
    if(rm) h+=card('sec-rm',st==='draft'?'Delete':st==='open'?'Cancel':'Hide','',rm);
    return h; }
  function itWords(words,itN){ if(!words.length) return '<span class="ad-ns">Write the title first.</span>'; var from=itN?words.length-itN:words.length;
    return words.map(function(x,i){ return '<button type="button" class="ad-itb'+(i>=from?' on':'')+'" data-itw="'+i+'" aria-pressed="'+(i===from)+'">'+esc(x)+'</button>'; }).join(''); }
  function ytBox(id){ return id?'<div class="ad-yt"><img src="https://i.ytimg.com/vi/'+id+'/mqdefault.jpg" alt=""><div><p class="ad-nt">'+ic('check')+'Found the video</p><p class="ad-ns">ID '+id+'. Check it’s the right one before you save.</p><a class="tl" href="https://youtu.be/'+id+'" target="_blank" rel="noopener">Open on YouTube'+ic('ext')+'</a></div></div>':''; }
  function chHTML(w){ return '<ol class="ad-ch" id="chList">'+w.chapters.map(function(c,i){ return '<li><input class="ad-in ad-ch-t" data-ch="0" data-i="'+i+'" value="'+esc(c[0])+'" aria-label="Time, chapter '+(i+1)+'" placeholder="0:00" inputmode="numeric"><input class="ad-in" data-ch="1" data-i="'+i+'" value="'+esc(c[1])+'" aria-label="Name, chapter '+(i+1)+'" placeholder="What this part is about"><button type="button" class="ad-ib" data-act="rmch" data-i="'+i+'" aria-label="Remove chapter '+(i+1)+'">'+ic('x')+'</button></li>'; }).join('')+'</ol>'+
    '<div class="ad-row-b"><button type="button" class="ad-add" data-act="addch">'+ic('plus')+'Add a chapter</button><button type="button" class="ad-add" data-act="pastech" aria-expanded="false" aria-controls="chPaste">'+ic('copy')+'Paste from the YouTube description</button></div>'+
    '<div class="ad-paste" id="chPaste" hidden><label class="ad-lb ad-lb-s" for="chTxt">Paste the lines that start with a time</label><textarea class="ad-in ad-ta" id="chTxt" rows="5" placeholder="0:00 What people who hire look at first&#10;6:40 Choosing which projects to show"></textarea><div class="ad-row-b"><button type="button" class="btn b-ink ad-save" data-act="usech">Use these chapters</button><button type="button" class="tl" data-act="pastech">Cancel</button></div><p class="ad-msg" id="m-ch" role="alert"></p></div>'; }

  function sideHTML(w){ var st=stage(w), m=missing(w), dirty=edChanged().length, h='<div class="ad-card ad-side">';
    h+='<p class="ad-kick">Status</p><p class="ad-side-st">'+stHTML(w)+'</p>';
    if(st==='draft'){ var miss={}; m.forEach(function(x){ miss[x[0]]=x[1]; });
      h+='<p class="ad-ns">Only admins can see it.</p><h3 class="ad-h3">Before you publish <span>'+(CHECK.length-m.length)+' of '+CHECK.length+'</span></h3><ul class="ad-chk">'+
        CHECK.map(function(c){ return miss[c[0]]?'<li><a href="#" data-goto="'+c[0]+'">'+miss[c[0]]+'</a></li>':'<li class="ok">'+ic('check')+'<span>'+c[1]+'</span></li>'; }).join('')+'</ul>'+
        '<button type="button" class="btn b-ink ad-save ad-pub" data-act="publish"'+(m.length?' aria-disabled="true"':'')+'>'+(dirty?'Save and publish':'Publish')+'</button>'+
        '<p class="ad-ns">'+(m.length?'Finish the '+pl(m.length,'thing')+' above first. ':'')+'Publishing puts it on the site, opens sign-ups and emails the '+pl(fans(),'member')+' who asked to hear about new workshops.</p>'; }
    else if(st==='open'||st==='live'){ h+='<p class="ad-ns">'+(st==='live'?'It’s happening now.':'Starts '+fd(w.date,{wd:1})+' at '+ft(w.time)+'.')+'</p><a class="ad-big" href="#w/'+w.id+'/people"><b>'+w.regs.length+'</b> signed up'+ic('arr')+'</a><p class="ad-ns'+(spotsLeft(w)?'':' ad-warn')+'">'+esc(spotsTxt(w))+'.</p>'+
      (w.ann?'<p class="ad-ns">Announced '+fd(w.ann.at)+' to '+pl(w.ann.n,'member')+' who asked to hear about new workshops.</p>':'')+
      '<div class="ad-side-a"><button type="button" class="tl" data-act="copylink">'+ic('copy')+'Copy the link</button><button type="button" class="tl" data-act="copymeet">'+ic('copy')+'Copy the Meet link</button></div>'; }
    else if(st==='rec'){ h+='<p class="ad-ns">Members who open it see “Recording coming soon”.</p><a class="ad-go" href="#sec-after" data-act="toafter">Add the recording'+ic('arr')+'</a>'; }
    else if(st==='cancelled'){ h+='<p class="ad-ns">The page says it’s cancelled and nobody can sign up. '+(w.regs.length?'The '+pl(w.regs.length,'person','people')+' who signed up got an email.':'Nobody had signed up.')+'</p>'+(w.regs.length?'<a class="ad-big" href="#w/'+w.id+'/people"><b>'+w.regs.length+'</b> had signed up'+ic('arr')+'</a>':''); }
    else if(st==='done'){ h+='<p class="ad-ns">The recording, kit and quotes are on the page.</p><a class="ad-big" href="#w/'+w.id+'/people"><b>'+w.regs.length+'</b> signed up'+ic('arr')+'</a>'; }
    if(st==='rec'||st==='done'){ var a=[['Recording',!!w.yt],['Chapters',w.chapters.length>0],['Kit files',w.files.length>0],['Testimonials',w.quotes.length>0]];
      h+='<h3 class="ad-h3">After the workshop <span>'+a.filter(function(x){ return x[1]; }).length+' of '+a.length+'</span></h3><ul class="ad-chk">'+a.map(function(x){ return x[1]?'<li class="ok">'+ic('check')+'<span>'+x[0]+'</span></li>':'<li><span class="ad-todo">'+x[0]+'</span></li>'; }).join('')+'</ul>'; }
    h+='</div><div class="ad-card ad-side ad-pv"><p class="ad-kick">On the site</p><a class="ad-pv-th" href="#w/'+w.id+'/preview" tabindex="-1" aria-hidden="true">'+thumb(w)+'</a><p class="ad-ns">'+(!w.pic?'<a href="#" data-goto="pic">Upload a cover</a> and it shows here, as people will see it on the site.':st==='draft'?'Not on the site until you publish. This is the cover people will see.':st==='cancelled'?'The site says it’s cancelled.':w.hidden?'Hidden from the list of workshops. This is its cover.':'This is its cover on the workshops page.')+'</p>'+
      '<a class="ad-go" href="#w/'+w.id+'/preview">See everything people see'+ic('arr')+'</a></div>';
    return h; }
  /* ---------- Preview: what people see, one place at a time (the workshops page, the workshop's page, a shared link,
     the reminder email), in a window of its own height so the page doesn't get long. It follows the workshop's state.
     Pointing at a part in "Where each part shows" switches to where it is and outlines it. Empty parts link to their field. ---------- */
  var HOME=SITE.replace(/workshops\/$/,''), pvT={};
  function tHTML(w,dot){ var t=w.title.trim(), it=(w.it||'').replace(/\.$/,'').trim(); if(!t) return '';
    if(!it||t.slice(-it.length)!==it) return esc(t)+(dot?'.':''); return esc(t.slice(0,t.length-it.length))+'<span class="it">'+esc(it)+(dot?'.':'')+'</span>'; }
  function gap(id,j,label,k){ return '<a class="ad-sv-miss" href="#w/'+id+'" data-j="'+j+'"'+(k?' data-pv="'+k+'"':'')+'>'+ic('plus')+label+'</a>'; }
  function mins(n){ return !n?'':n<60?n+' min':Math.floor(n/60)+' h'+(n%60?' '+(n%60)+' min':''); }
  /* the card on the workshops page before it happens: the same card on the public page and the members' page */
  function svUp(w,id,st){ var full=w.hosts.map(function(k){ return T(k).name; });
    return '<div class="ad-sv-up'+(st==='cancelled'?' ad-sv-off':'')+'"><div class="ad-sv-upt"><p class="ad-sv-k">'+(st==='live'?'Happening now':st==='cancelled'?'Cancelled':'Coming up')+'</p>'+
      (w.title.trim()?'<p class="ad-sv-h" data-pv="title">'+tHTML(w)+'</p>':gap(id,'w-title','Add a title','title'))+
      (w.date?'<p class="ad-sv-d" data-pv="date">'+fd(w.date,{wd:1,long:1})+', '+ft(w.time)+' IST</p>':gap(id,'w-date','Pick a date','date'))+
      (st==='cancelled'||st==='live'?'':w.cap>=1?'<p class="ad-sv-m ad-sv-sp" data-pv="cap">'+(st==='draft'?w.cap+' spots':spotsLeft(w)?spotsLeft(w)+' of '+w.cap+' spots left':'No spots left')+'</p>':gap(id,'w-cap','Add how many spots','cap'))+
      '<p class="ad-sv-m" data-pv="hosts">Live on Google Meet'+(full.length?' · Taught by '+esc(and(full)):'')+'</p>'+(full.length?'':gap(id,'sec-hosts','Pick who’s teaching','hosts'))+
      '<p class="ad-sv-x">'+(st==='cancelled'?'This workshop is cancelled.':'You watch it live on Google Meet and can ask questions while it’s on. The recording and the kit stay here afterwards.')+'</p>'+
      (st==='cancelled'?'':'<span class="ad-sv-btn'+(st!=='live'&&st!=='draft'&&w.cap>=1&&!spotsLeft(w)?' ad-sv-btn-off':'')+'">'+(st==='live'?'Join on Google Meet':st!=='draft'&&w.cap>=1&&!spotsLeft(w)?'No spots left':'Save your spot')+'</span>')+'</div><div class="ad-sv-upc" data-pv="title line hosts">'+thumb(w)+'</div></div>'; }
  /* the card in "Past workshops" */
  function svPast(w,id,st){ return '<div class="ad-sv-pc"><p class="ad-sv-bdl"><i class="'+(st==='rec'?'w':'')+'" aria-hidden="true"></i>'+(st==='rec'?'Recording coming soon':'Recording available')+' · '+fd(w.date,{y:1})+'</p><div data-pv="title line hosts">'+thumb(w)+'</div>'+
    '<p class="ad-sv-pcl"><span class="ad-sv-go">'+ic('arr')+'</span>View workshop</p><p class="ad-sv-pcm" data-pv="hosts">Taught by '+esc(hostNames(w.hosts))+'</p></div>'; }
  /* the workshop's own page after it happened */
  function svPage(w,id,st){ var m=mins(w.ytMins), facts=[fd(w.date,{wd:1,long:1,y:1})];
    if(m) facts.push(m); if(w.chapters.length) facts.push(pl(w.chapters.length,'chapter')); if(w.hosts.length) facts.push('Taught by '+hostNames(w.hosts));
    function sec(k,t,body,empty,j,add){ return '<div class="ad-sv-s" data-pv="'+k+'"><p class="ad-sv-st">'+t+'</p>'+(body||'<div class="ad-sv-none"><p>'+empty+'</p>'+gap(id,j,add)+'</div>')+'</div>'; }
    var get=w.get.filter(function(x){ return x.trim(); }), files=w.files.filter(function(f){ return f.file; }), qs=w.quotes.filter(function(q){ return q.text.trim(); });
    var h='<div class="ad-sv-pg"><div><p class="ad-sv-k">'+(w.yt?'Workshop · Recorded ':'Past workshop · ')+fd(w.date,{y:1})+'</p><p class="ad-sv-h" data-pv="title">'+tHTML(w,1)+'</p>'+(w.line.trim()?'<p class="ad-sv-ln" data-pv="line">'+esc(w.line)+'</p>':'')+'<p class="ad-sv-f">'+facts.map(function(f){ return '<span>'+esc(f)+'</span>'; }).join('')+'</p></div>';
    h+='<div class="ad-sv-rec" data-pv="yt">'+(w.yt?'<img src="https://i.ytimg.com/vi/'+w.yt+'/mqdefault.jpg" alt="" loading="lazy"><span class="ad-sv-play">'+ic('play')+'Play'+(m?' · '+m:'')+'</span>':thumb(w)+'<span class="ad-sv-soon">Recording coming soon</span>')+'</div>'+(w.yt?'':gap(id,'w-yt','Add the recording','yt'));
    h+=sec('ch','Chapters',w.chapters.length?'<ol class="ad-sv-ch">'+w.chapters.map(function(c){ return '<li><b>'+esc(c[0])+'</b><span>'+esc(c[1])+'</span></li>'; }).join('')+'</ol>':'','There are no chapters, so this part isn’t on the page.','w-ch','Add chapters');
    h+=sec('summary','Under the title',w.summary.trim()?'<p class="ad-sv-p">'+esc(w.summary)+'</p>':'','“What it’s about” is empty, so there’s no paragraph under the title.','w-summary','Add what it’s about');
    h+=sec('get','What we covered',get.length?'<ol class="ad-sv-wc">'+get.map(function(x,i){ return '<li><b>'+(i+1)+'</b><span>'+esc(x)+'</span></li>'; }).join('')+'</ol>':'','“What it covers” is empty, so this part isn’t on the page.','w-get','Add what it covers');
    h+=sec('files','The kit',files.length?'<ul class="ad-sv-kit">'+files.map(function(f){ return '<li><span>PDF</span><b>'+esc(f.title||'Untitled')+'</b><em>'+esc(f.line)+'</em></li>'; }).join('')+'</ul><p class="ad-sv-sm">People need an account to download it.</p>':'','There are no files, so there’s no kit.','w-files','Add files');
    h+=sec('quotes','What people said',qs.length?'<ul class="ad-sv-q">'+qs.map(function(q){ return '<li><p>“'+esc(q.text)+'”</p><b>'+esc(q.name)+'</b><span>'+esc(q.who)+'</span></li>'; }).join('')+'</ul>':'','There are no testimonials, so this part isn’t on the page.','w-quotes','Add a testimonial');
    h+=sec('hosts','Taught by',w.hosts.length?'<ul class="ad-sv-by">'+w.hosts.map(function(k){ var t=T(k); return '<li>'+photo(t)+'<span><b>'+esc(t.name)+'</b><em>'+esc(t.role)+'</em></span></li>'; }).join('')+'</ul>':'','Nobody is picked.','sec-hosts','Pick who taught it');
    return h+'</div>'; }
  /* the preview a chat app shows when someone pastes the link */
  function svShare(w,id){ var p=w.pic;
    return '<div class="ad-sv-chat"><div class="ad-sv-sh"><div class="ad-sv-shi" data-pv="pic">'+(p&&(p.thumb||p.src)?'<img src="'+(p.thumb||p.src)+'" alt="">':p?'<span class="ad-sv-img">'+ic('img')+esc(p.name)+'</span>':gap(id,'w-pic','Upload a cover'))+'</div>'+
      '<div class="ad-sv-sht"><b data-pv="title">'+(w.title.trim()?esc(w.title.trim())+' · Cohorts':'Cohorts')+'</b>'+(w.summary.trim()?'<span data-pv="summary">'+esc(w.summary)+'</span>':gap(id,'w-summary','Add what it’s about','summary'))+'<em data-pv="slug">'+esc(HOME.replace(/\/$/,''))+'</em></div></div>'+
      '<p class="ad-sv-lnk" data-pv="slug">'+esc(SITE+(w.slug||''))+'</p></div>'; }
  /* the reminder email, sent the day before to people who signed up */
  function svMail(w,id){ var p=w.mailPic, meet=okMeet(w.meet)?w.meet.trim().replace(/^https?:\/\//,''):'', t=w.title.trim();
    return '<div class="ad-sv-em"><p class="ad-sv-ems"><b data-pv="title">Tomorrow: '+(t?esc(t):'your workshop')+'</b><span>From Cohorts</span></p>'+
      (p?'<div data-pv="mailPic">'+(p.thumb?'<img class="ad-sv-emi" src="'+p.thumb+'" alt="">':'<span class="ad-sv-img ad-sv-emi">'+ic('img')+esc(p.name)+'</span>')+'</div>':'<div class="ad-sv-emx" data-pv="mailPic">No picture at the top. '+gap(id,'w-mailPic','Add one')+'</div>')+
      '<p>Hi Ananya,</p><p data-pv="date">'+(t?esc(t):'The workshop')+' is tomorrow'+(w.date?', '+fd(w.date,{wd:1,long:1})+', at '+ft(w.time)+' IST':'')+'. Join on Google Meet with the button below. You can ask questions while we teach.</p>'+
      (meet?'<div data-pv="meet"><p><span class="ad-sv-btn">Join on Google Meet</span></p><p class="ad-sv-sm">'+esc(meet)+'</p></div>':gap(id,'w-meet','Add the Google Meet link','meet'))+
      (w.dial.trim()?'<p class="ad-sv-sm" data-pv="dial">Or join by phone: '+esc(w.dial)+(w.pin.trim()?', PIN '+esc(w.pin):'')+'</p>':'<p class="ad-sv-sm ad-sv-emx" data-pv="dial">No phone dial-in, so this line isn’t in the email.</p>')+'</div>'; }
  /* the WhatsApp reminder, sent the day before to the number each person gave when they saved their spot */
  function svWa(w,id){ var meet=okMeet(w.meet)?w.meet.trim().replace(/^https?:\/\//,''):'', t=w.title.trim();
    return '<div class="ad-sv-wa"><p class="ad-sv-wah"><b>Cohorts</b><span>WhatsApp</span></p><div class="ad-sv-wab">'+
      '<p>Hi Ananya, <b data-pv="title">'+(t?esc(t):'your workshop')+'</b> is tomorrow'+(w.date?'<span data-pv="date">, '+fd(w.date,{wd:1})+' at '+ft(w.time)+' IST</span>':'')+'.</p>'+
      (meet?'<p data-pv="meet">Join on Google Meet: <u>'+esc(meet)+'</u></p>':'<p>'+gap(id,'w-meet','Add the Google Meet link','meet')+'</p>')+
      '<p>You can ask questions while we teach. See you there.</p><span class="ad-sv-wat">9:00 am</span></div>'+
      '<p class="ad-sv-sm">Sent to the WhatsApp number they gave when they saved their spot. Rejected and removed people don’t get it.</p></div>'; }
  /* which place each part is in, for the state the workshop is in */
  function pvPlaces(st){ var after=st==='rec'||st==='done';
    if(st==='cancelled') return [['list','Workshops page',HOME+'workshops']];
    return after?[['page','The workshop’s page',SITE],['list','Workshops page',HOME+'workshops'],['share','Shared link','']]:[['list','Workshops page',HOME+'workshops'],['share','Shared link',''],['mail','Reminder email',''],['wa','WhatsApp reminder','']]; }
  function pvWhere(st,k){ var after=st==='rec'||st==='done';
    var A={title:'page',line:'page',hosts:'page',yt:'page',ch:'page',summary:'page',get:'page',files:'page',quotes:'page',pic:'share'};
    var B={title:'list',line:'list',date:'list',hosts:'list',cap:'list',summary:'share',pic:'share',slug:'share',meet:'mail',dial:'mail',mailPic:'mail'};
    var p=(after?A:B)[k]; return st==='cancelled'&&p!=='list'?'':p||''; }
  /* every field, grouped by who sees it */
  function svWhere(w,id,st){ var after=st==='rec'||st==='done';
    var has={title:w.title.trim(),line:w.line.trim(),date:w.date,cap:w.cap>=1,hosts:w.hosts.length,summary:w.summary.trim(),pic:w.pic,slug:w.slug,meet:okMeet(w.meet),dial:w.dial.trim(),mailPic:w.mailPic,cohort:w.cohort.trim(),
      yt:w.yt,ch:w.chapters.length,get:w.get.some(function(x){ return x.trim(); }),files:w.files.some(function(f){ return f.file; }),quotes:w.quotes.some(function(q){ return q.text.trim(); })};
    function row(n,k,j,note,opt){ var ok=!!has[k], at=pvWhere(st,k);
      return '<li class="'+(ok?'ok':opt?'op':'no')+'"><a href="#w/'+id+'" data-j="'+j+'"'+(at?' data-k="'+k+'"':'')+'>'+(ok?ic('check'):'<i aria-hidden="true"></i>')+'<span><b>'+n+(ok||opt?'':' <span class="ad-wh-m">Missing</span>')+'</b>'+(note?'<em>'+note+'</em>':'')+'</span><span class="sr">'+(ok?'. Filled in.':'. Empty.')+'</span></a></li>'; }
    function grp(t,rows,note){ return '<div class="ad-wh-g"><p class="ad-wh-gh">'+t+'</p>'+(note?'<p class="ad-ns ad-wh-n">'+note+'</p>':'')+'<ul>'+rows+'</ul></div>'; }
    var h='<div class="ad-card ad-wh"><h2>Where each part shows</h2><p class="ad-ns"><span class="ad-wh-pt">Point at one to see it in the preview. </span>Click one to change it.</p>';
    if(!after){
      h+=grp(st==='draft'?'On the site, once you publish':'On the site',row('Title','title','w-title','On the card')+row('Line under the title','line','w-line','After the title on its page',1)+row('Date and start time','date','w-date','On the card')+row('Who’s teaching','hosts','sec-hosts','Names on the card')+row('Spots','cap','w-cap','On the card: how many are left')+row('What it’s about','summary','w-summary','Under the title on its page, and when someone shares the link')+row('Cover','pic','w-pic','On the card, and when someone shares the link')+row('Page address','slug','w-slug','The link itself'));
      h+=grp('Only for people who sign up',row('Google Meet link','meet','w-meet','In the email and WhatsApp reminders, and on their Workshops page on the day')+row('Phone dial-in and PIN','dial','w-dial','In the reminder email',1)+row('Small picture for emails','mailPic','w-mailPic','At the top of the reminder email',1));
      if(st!=='cancelled') h+=grp('After the workshop',row('Recording','yt','w-yt','',1)+row('Chapters','ch','w-ch','',1)+row('What it covers','get','w-get','Shown as “What we covered”',1)+row('Files for the kit','files','w-files','People need an account to download it',1)+row('Testimonials','quotes','w-quotes','Shown as “What people said”',1),'These show on its page once it has happened.');
    } else {
      h+=grp('On the site',row('Title','title','w-title','On the card and the page')+row('Line under the title','line','w-line','After the title on its page',1)+row('Who’s teaching','hosts','sec-hosts','Faces, names and roles')+row('Recording','yt','w-yt')+row('Chapters','ch','w-ch','',1)+row('What it’s about','summary','w-summary','Under the title on its page')+
        row('What it covers','get','w-get','Shown as “What we covered”',1)+row('Files for the kit','files','w-files','People need an account to download it',1)+row('Testimonials','quotes','w-quotes','Shown as “What people said”',1)+row('Cover','pic','w-pic','On the card, and when someone shares the link',1));
    }
    h+=grp('Only admins see',row('Cohort name','cohort','w-cohort','To tell workshops apart in admin',1)+(after?row('Google Meet link, dial-in and PIN','meet','w-meet','Not used after the workshop',1):''));
    return h+'</div>'; }
  function pvHTML(w){ var st=stage(w), id=w.id, after=st==='rec'||st==='done', P=pvPlaces(st), cur=pvT[id]&&P.some(function(p){ return p[0]===pvT[id]; })?pvT[id]:P[0][0];
    var B={draft:['sun','Not on the site yet','Only admins can see a draft. After you publish, people see it like this.'],
      open:['mint','On the site now',w.hidden?'It’s hidden from the list of workshops. People with the link can still open it and sign up.':'Anyone can see it, and people with an account can sign up.'],
      live:['tom','Happening now','People who signed up see a button to join on Google Meet.'],
      rec:['tom','On the site as a past workshop','The recording isn’t added yet, so the page says “Recording coming soon”.'],
      done:['ink','On the site as a past workshop','Anyone can watch the recording. The kit needs an account.'],
      cancelled:['mu','The site says it’s cancelled','Nobody can sign up.']}[st];
    var body={list:function(){ return after?svPast(w,id,st):svUp(w,id,st); },page:function(){ return svPage(w,id,st); },share:function(){ return svShare(w,id); },mail:function(){ return svMail(w,id); },wa:function(){ return svWa(w,id); }};
    var sub={list:st==='draft'?'After you publish':after?'Under “Past workshops”':'',page:'',share:'What WhatsApp and other apps show when someone pastes the link.',mail:'Sent the day before, only to people who signed up.',wa:'Sent the day before, on WhatsApp, only to people who signed up.'};
    var h='<div class="ad-pvw"><div class="ad-pvw-m"><section class="ad-card ad-pvw-f"><div class="ad-pvw-hd"><p class="ad-nt"><i class="ad-pvw-d ad-pvw-'+B[0]+'" aria-hidden="true"></i>'+B[1]+'</p><p class="ad-ns">'+B[2]+
      (after&&w.hidden?' It’s hidden from the list of workshops. People with the link can still open it.':'')+(edChanged().length?' This includes changes you haven’t saved yet.':'')+'</p></div>'+
      (P.length>1?'<div class="ad-tabs ad-pvw-t" role="tablist" aria-label="Where">'+P.map(function(p){ return '<button type="button" role="tab" id="pvt-'+p[0]+'" aria-controls="pvp-'+p[0]+'" aria-selected="'+(p[0]===cur)+'" data-pvt="'+p[0]+'">'+p[1]+'</button>'; }).join('')+'</div>':'')+
      P.map(function(p){ return '<div class="ad-pvw-p" id="pvp-'+p[0]+'" role="tabpanel" aria-labelledby="pvt-'+p[0]+'" data-pvp="'+p[0]+'"'+(p[0]===cur?'':' hidden')+'><div class="ad-sv">'+
        (p[2]?'<p class="ad-sv-u">'+ic('lock')+'<span>'+esc(p[0]==='page'?SITE+(w.slug||''):p[2])+'</span><em class="ad-sv-uw">'+sub[p[0]]+'</em></p>':'<p class="ad-sv-u ad-sv-u2">'+ic(p[0]==='mail'?'mail':'chat')+'<span>'+sub[p[0]]+'</span></p>')+'<div class="ad-sv-in ad-pvw-sc ad-sv-in-'+p[0]+'">'+body[p[0]]()+'</div></div></div>'; }).join('')+
      '</section></div><aside class="ad-pvw-s" aria-label="Where each part shows">'+svWhere(w,id,st)+'</aside></div>';
    return h; }
  function pvShow(id,p){ pvT[id]=p; $$('[data-pvt]',view).forEach(function(t){ t.setAttribute('aria-selected',String(t.getAttribute('data-pvt')===p)); }); $$('[data-pvp]',view).forEach(function(d){ d.hidden=d.getAttribute('data-pvp')!==p; }); }
  function pvMark(k,st,id){ $$('.ad-sv-hl',view).forEach(function(x){ x.classList.remove('ad-sv-hl'); }); if(!k) return; var p=pvWhere(st,k); if(!p) return; pvShow(id,p);
    var pane=$('[data-pvp="'+p+'"]',view), els=pane?$$('[data-pv~="'+k+'"]',pane):[]; els.forEach(function(x){ x.classList.add('ad-sv-hl'); });
    var sc=pane&&pane.querySelector('.ad-pvw-sc'); if(sc&&els[0]&&sc.scrollHeight>sc.clientHeight){ var r=els[0].getBoundingClientRect(), s=sc.getBoundingClientRect(); if(r.top<s.top+8||r.bottom>s.bottom-8) sc.scrollTo({top:sc.scrollTop+r.top-s.top-Math.max(16,(s.height-r.height)/2),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); } }
  function pvH(w){ var st=stage(w), id=w.id;
    return {click:function(e){ var t=e.target.closest('[data-pvt]'); if(t){ pvMark(''); pvShow(id,t.getAttribute('data-pvt')); } },
      keydown:tabKeys,
      mouseover:function(e){ var r=e.target.closest('[data-k]'); if(r) pvMark(r.getAttribute('data-k'),st,id); },
      mouseout:function(e){ var r=e.target.closest('[data-k]'); if(r&&!r.contains(e.relatedTarget)) pvMark(''); },
      focusin:function(e){ var r=e.target.closest('[data-k]'); pvMark(r?r.getAttribute('data-k'):'',st,id); } }; }
  function side(){ var s=$('#edSide'); if(s) s.innerHTML=sideHTML(E.w); var hd=$('#edH'); if(hd) hd.textContent=E.w.title||(E.isNew?'New workshop':'Untitled workshop'); }
  function goField(k){ var map={title:'f-title',date:'f-date',hosts:'f-hosts',summary:'f-summary',meet:'f-meet',pic:'w-pic'}, el=document.getElementById(map[k]||('f-'+k));
    if(!el) return; el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    var f=el.matches('input,textarea,button')?el:el.querySelector('input:not([type=file]),textarea,button,label[role=button]'); if(f){ setTimeout(function(){ f.focus({preventScroll:true}); },350); }
    var m=$('#m-'+(k==='pic'?'u-pic':k)); if(m&&!m.textContent) m.textContent=({title:'Add a title.',date:'Pick a date that’s still ahead.',hosts:'Pick at least one person.',summary:'Add what it’s about.',meet:'Paste the Google Meet link, like https://meet.google.com/abc-defg-hij',pic:'Upload a cover.'})[k]||''; }
  function edValidate(w){ var bad=[];
    if(w.slug&&!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.slug)) bad.push(['slug','Use small letters, numbers and dashes only.']);
    if(w.slug&&S.ws.some(function(x){ return x.id!==w.id&&x.slug===w.slug; })) bad.push(['slug','Another workshop uses this address. Change a word.']);
    var taken=w.regs.length;
    if(!(w.cap>=1)) bad.push(['cap','Add how many spots there are, like 100.']);
    else if(w.status!=='draft'&&w.cap<taken) bad.push(['cap',pl(taken,'person has','people have')+' a spot already. Pick '+taken+' or more.']);
    if(w.meet.trim()&&!okMeet(w.meet)) bad.push(['meet','This isn’t a Google Meet link. It looks like https://meet.google.com/abc-defg-hij']);
    if(E.yt.trim()&&!ytId(E.yt)) bad.push(['yt','This isn’t a YouTube link. Copy it from the Share button on YouTube.']);
    bad.forEach(function(b){ var m=$('#m-'+b[0]); if(m) m.textContent=b[1]; });
    if(bad.length){ var f=$('#f-'+bad[0][0]); if(f){ f.scrollIntoView({block:'center'}); f.focus({preventScroll:true}); } toast('Fix the '+(bad.length>1?bad.length+' fields':'field')+' in red first.'); }
    return !bad.length; }
  var saving=false;
  /* answers a promise: the server's reply, or null if it didn't save */
  function edSave(quiet){ var w=E.w; if(saving) return Promise.resolve(null); if(!edValidate(w)) return Promise.resolve(null);
    if(uploading(w)){ toast('Wait for the upload to finish, then save.'); return Promise.resolve(null); }
    w.get=w.get.filter(function(p,i){ return p.trim()||i===0; });
    saving=true; var bs=$('#barS'); if(bs) bs.disabled=true; var ed=E;
    return call('saveWorkshop',{w:wire(w),isNew:E.isNew},true).then(function(r){ saving=false; if(bs) bs.disabled=false; if(!r) return null;
      var nw=r.w, wasNew=ed.isNew, i=-1; S.ws.forEach(function(x,j){ if(x.id===nw.id) i=j; }); if(i<0) S.ws.push(nw); else S.ws[i]=nw;
      if(E!==ed){ railDot(); return r; }
      E.w=clone(nw); E.base=JSON.stringify(E.w); E.isNew=false; E.id=nw.id; E.yt=nw.yt?'https://youtu.be/'+nw.yt:''; E.slugHand=!!nw.slug&&nw.slug!==slugify(nw.title);
      form.wid=nw.id; form.what='“'+(nw.title||'this workshop')+'”';
      if(wasNew){ history.replaceState(null,'','#w/'+nw.id); cur=location.hash; }
      dirtyCheck(); if(!quiet) toast(wasNew?'Saved as a draft. Only admins can see it.':'Saved'); renderEd(''); railDot(); return r; }); }
  function setStatus(s,msg){ var prev=E.w.status, ed=E; E.w.status=s; edSave(true).then(function(r){ if(!r){ if(ed.w.status===s) ed.w.status=prev; if(E===ed) side(); return; } toast(typeof msg==='function'?msg(r):msg); }); }
  function mailNote(r){ return r.mailOff?' Email isn’t set up yet, so nobody was emailed.':r.failed?' '+pl(r.failed,'email')+' didn’t go through.':''; }

  var edH={
    input:function(e){ var t=e.target, w=E.w, k=t.getAttribute('data-k'), m;
      if(t.id==='f-yt'){ E.yt=t.value; w.yt=ytId(t.value); $('#ytBox').innerHTML=ytBox(w.yt); $('#m-yt').textContent=''; }
      else if(k){ if(t.tagName==='SELECT'&&k==='mins') w[k]=+t.value; else if(k==='cap') w.cap=t.value===''?null:Math.floor(+t.value); else w[k]=t.value;
        if(k==='title'){ var words=w.title.trim().split(/\s+/).filter(Boolean), it=w.it&&w.title.trim().slice(-w.it.length)===w.it?w.it:(words.length?words[words.length-1]:'');
          w.it=words.length?it:''; $('#itw').innerHTML=itWords(words,w.it?w.it.split(/\s+/).length:0);
          if(w.status==='draft'&&!E.slugHand){ w.slug=slugify(w.title); $('#f-slug').value=w.slug; } }
        if(k==='slug'){ E.slugHand=true; }
        if(k==='summary') $('#sumN').textContent=w.summary.length;
        m=$('#m-'+(t.id||'').replace('f-','')); if(m) m.textContent=''; }
      else if(t.hasAttribute('data-list')) w[t.getAttribute('data-list')][+t.getAttribute('data-i')]=t.value;
      else if(t.hasAttribute('data-ch')) w.chapters[+t.getAttribute('data-i')][+t.getAttribute('data-ch')]=t.value;
      else if(t.hasAttribute('data-fl')) w.files[+t.getAttribute('data-i')][t.getAttribute('data-fl')]=t.value;
      else if(t.hasAttribute('data-q')) w.quotes[+t.getAttribute('data-i')][t.getAttribute('data-q')]=t.value;
      if(t.classList.contains('ad-ta')) grow(t);
      side(); dirtyCheck(); },
    change:function(e){ var t=e.target;
      if(t.hasAttribute('data-hidden')){ E.w.hidden=t.checked; side(); dirtyCheck(); }
      else if(t.type==='file'&&t.files[0]) takeFile(t.getAttribute('data-u'),t.files[0]); },
    dragover:function(e){ var d=e.target.closest('.ad-drop'); if(d){ e.preventDefault(); d.classList.add('ad-over'); } },
    dragleave:function(e){ var d=e.target.closest('.ad-drop'); if(d&&!d.contains(e.relatedTarget)) d.classList.remove('ad-over'); },
    drop:function(e){ var d=e.target.closest('.ad-drop'); if(!d) return; e.preventDefault(); d.classList.remove('ad-over'); var f=e.dataTransfer.files[0]; if(f) takeFile(d.getAttribute('data-drop'),f); },
    keydown:function(e){ var t=e.target;
      if(t.tagName==='INPUT'&&t.hasAttribute('data-list')&&e.key==='Enter'){ e.preventDefault(); var k=t.getAttribute('data-list'), i=+t.getAttribute('data-i'); E.w[k].splice(i+1,0,''); renderEd(''); dirtyCheck(); focusEl('#l-'+k+'-'+(i+1)); }
      else if(t.hasAttribute('data-list')&&e.key==='Backspace'&&!t.value&&E.w[t.getAttribute('data-list')].length>1){ e.preventDefault(); var k2=t.getAttribute('data-list'), j=+t.getAttribute('data-i'); E.w[k2].splice(j,1); renderEd(''); dirtyCheck(); focusEl('#l-'+k2+'-'+Math.max(0,j-1),true); } },
    click:function(e){ var t=e.target, w=E.w, b;
      if((b=t.closest('[data-goto]'))){ e.preventDefault(); goField(b.getAttribute('data-goto')); return; }
      if((b=t.closest('[data-host]'))){ var k=b.getAttribute('data-host'), i=w.hosts.indexOf(k); if(i>-1) w.hosts.splice(i,1); else w.hosts.push(k); $('#m-hosts').textContent='';
        $$('.ad-host',view).forEach(function(x){ var j=w.hosts.indexOf(x.getAttribute('data-host')), n=x.querySelector('.ad-host-n'); x.setAttribute('aria-pressed',j>-1); if(n) n.remove(); if(j>-1) x.insertAdjacentHTML('beforeend','<i class="ad-host-n" aria-label="Number '+(j+1)+'">'+(j+1)+'</i>'); });
        side(); dirtyCheck(); return; }
      if((b=t.closest('[data-itw]'))){ var words=w.title.trim().split(/\s+/), n2=+b.getAttribute('data-itw'); w.it=words.slice(n2).join(' '); $('#itw').innerHTML=itWords(words,words.length-n2); focusEl('[data-itw="'+n2+'"]'); side(); dirtyCheck(); return; }
      if((b=t.closest('[data-dp]'))){ var past=happened(w); openCal(b,w.date,past?'':TODAY,function(v){ w.date=v; b.innerHTML='<span>'+fd(v,{wd:1,y:1})+'</span>'+ic('cal'); $('#m-date').textContent=''; side(); dirtyCheck(); }); return; }
      b=t.closest('[data-act]'); if(!b) return; var a=b.getAttribute('data-act'), l=b.getAttribute('data-l'), ix=+b.getAttribute('data-i');
      if(a==='add'){ w[l].push(''); renderEd(''); dirtyCheck(); focusEl('#l-'+l+'-'+(w[l].length-1)); }
      else if(a==='rm'){ var old=w[l][ix]; w[l].splice(ix,1); if(!w[l].length) w[l].push(''); renderEd(''); dirtyCheck(); if(old&&old.trim()) toast('Removed',function(){ w[l].splice(ix,0,old); if(w[l].length>1&&!w[l][w[l].length-1].trim()&&ix<w[l].length-1) {} renderEd(''); dirtyCheck(); }); }
      else if(a==='up'){ var x=w[l][ix]; w[l][ix]=w[l][ix-1]; w[l][ix-1]=x; renderEd(''); dirtyCheck(); focusEl('[data-act="up"][data-l="'+l+'"][data-i="'+(ix-1)+'"]')||focusEl('#l-'+l+'-'+(ix-1)); }
      else if(a==='addch'){ w.chapters.push(['','']); renderEd(''); dirtyCheck(); focusEl('[data-ch="0"][data-i="'+(w.chapters.length-1)+'"]'); }
      else if(a==='rmch'){ w.chapters.splice(ix,1); renderEd(''); dirtyCheck(); }
      else if(a==='pastech'){ var p=$('#chPaste'), on=p.hidden; p.hidden=!on; $$('[data-act="pastech"][aria-expanded]',view).forEach(function(x){ x.setAttribute('aria-expanded',on); }); if(on) $('#chTxt').focus(); }
      else if(a==='usech'){ var got=[]; $('#chTxt').value.split(/\n/).forEach(function(line){ var mm=/^\s*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.+?)\s*$/.exec(line); if(mm) got.push([mm[1],mm[2]]); });
        if(!got.length){ $('#m-ch').textContent='No lines started with a time like 0:00 or 1:02:30. Check what you pasted.'; return; }
        var before=clone(w.chapters); w.chapters=got; renderEd(''); dirtyCheck(); toast('Added '+pl(got.length,'chapter'),before.length?function(){ w.chapters=before; renderEd(''); dirtyCheck(); }:null); }
      else if(a==='addfile'){ w.files.push({title:'',line:'',file:null}); renderEd(''); dirtyCheck(); focusEl('#k-t-'+(w.files.length-1)); }
      else if(a==='rmfile'){ var f=w.files.splice(ix,1)[0]; renderEd(''); dirtyCheck(); toast('Removed '+(f.title||'the file'),function(){ w.files.splice(ix,0,f); renderEd(''); dirtyCheck(); }); }
      else if(a==='addq'){ w.quotes.push({text:'',name:'',who:''}); renderEd(''); dirtyCheck(); focusEl('[data-q="text"][data-i="'+(w.quotes.length-1)+'"]'); }
      else if(a==='rmq'){ var q=w.quotes.splice(ix,1)[0]; renderEd(''); dirtyCheck(); toast('Removed the quote',function(){ w.quotes.splice(ix,0,q); renderEd(''); dirtyCheck(); }); }
      else if(a==='unfile'){ var u=b.getAttribute('data-u'); if(/^file/.test(u)) w.files[+u.slice(4)].file=null; else w[u]=null; renderEd(''); dirtyCheck(); }
      else if(a==='toafter'){ e.preventDefault(); var s=$('#sec-after'); s.scrollIntoView({block:'start'}); $('#f-yt').focus({preventScroll:true}); }
      else if(a==='copylink') copy('https://'+SITE+w.slug,'Copied the link');
      else if(a==='copymeet') copy(w.meet,'Copied the Meet link');
      else if(a==='publish'){ var m=missing(w); if(m.length){ goField(m[0][0]); return; }
        var nf=fans(); ask({title:'Publish “'+esc(w.title)+'”?',body:'It goes on the site and sign-ups open'+(edChanged().length?'. Your changes are saved too':'')+'. '+(nf?'We email the '+pl(nf,'member')+' who turned on “Email me when a workshop is announced”. ':'')+'The page address can’t change after this.',ok:'Publish'}).then(function(y){ if(!y) return; setStatus('published',function(r){ return 'Published. Sign-ups are open'+(r.sent?', and '+pl(r.sent,'member')+' got the announcement email.':'.')+mailNote(r); }); }); }
      else if(a==='unpub') ask({title:'Move it back to drafts?',body:'It comes off the site. You can publish it again later.',ok:'Move back to drafts'}).then(function(y){ if(y) setStatus('draft','Moved back to drafts'); });
      else if(a==='cancel') ask({title:'Cancel “'+esc(w.title)+'”?',body:'We email the '+pl(w.regs.length,'person','people')+' who signed up, and the page says it’s cancelled. You can’t undo this.',ok:'Cancel the workshop',cancel:'Keep it',red:true}).then(function(y){ if(y) setStatus('cancelled',function(r){ return 'Cancelled.'+(r.sent?' '+pl(r.sent,'person','people')+' got an email.':'')+mailNote(r); }); });
      else if(a==='del') ask({title:'Delete this draft?',body:'“'+esc(w.title||w.cohort)+'” and its pictures are deleted. You can’t undo this.',ok:'Delete the draft',cancel:'Keep it',red:true}).then(function(y){ if(!y) return;
        call('deleteDraft',{id:w.id},true).then(function(r){ if(!r) return; S.ws=S.ws.filter(function(x){ return x.id!==w.id; }); form=null; E=null; location.hash='#workshops'; toast('Draft deleted'); }); }); }
  };
  function focusEl(s,end){ var el=$(s,view); if(el){ el.focus(); if(end&&el.value!=null&&el.setSelectionRange){ var n=el.value.length; el.setSelectionRange(n,n); } } return el; }
  function takeFile(u,f){ var w=E.w, img=!/^file/.test(u), msg=$('#m-u-'+u), kit=img?null:w.files[+u.slice(4)];
    function redraw(){ if(E&&E.w===w&&/^#w\/[^/]+$/.test(location.hash)){ renderEd(''); dirtyCheck(); } }
    if(img){ if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ msg.textContent='Use a JPG, PNG or WebP picture.'; return; }
      if(f.size>1e6){ msg.textContent='This picture is '+size(f.size)+'. It needs to be under 1 MB. Export it as JPG or WebP at a smaller size, then try again.'; return; }
      var r=new FileReader(); r.onload=function(){ var im=new Image(); im.onload=function(){ var c=document.createElement('canvas'), s=Math.min(1,(u==='pic'?960:480)/im.width); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s);
          c.getContext('2d').drawImage(im,0,0,c.width,c.height); var o={name:f.name,size:f.size,thumb:c.toDataURL('image/jpeg',.8),up:true}; w[u]=o; redraw();
          sendFile(f,'workshops',function(path){ o.src=path; delete o.up; redraw(); },function(){ if(w[u]===o) w[u]=null; redraw(); }); }; im.src=r.result; }; r.readAsDataURL(f); }
    else { if(f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name)){ msg.textContent='Use a PDF file.'; return; } if(f.size>2e7){ msg.textContent='This file is '+size(f.size)+'. It needs to be under 20 MB.'; return; }
      var o2={name:f.name,size:f.size,up:true}; kit.file=o2; redraw();
      sendFile(f,'resources',function(path){ o2.src=path; delete o2.up; redraw(); },function(){ if(kit.file===o2) kit.file=null; redraw(); }); } }
  /* one file to the server (app/admin/actions.js, uploadFile): it answers with the path the database keeps */
  function sendFile(f,kind,ok,no){ var fd=new FormData(); fd.append('file',f); fd.append('kind',kind);
    call('uploadFile',fd,true).then(function(r){ if(r&&r.path) ok(r.path); else no(); }); }

  /* the calendar for picking a date */
  function openCal(btn,val,min,pick){ var old=$('.ad-cal'); if(old){ var same=old.parentNode===btn.parentNode; old.remove(); if(same) return; }
    var sh=(val||min||TODAY).slice(0,7), y=+sh.slice(0,4), mo=+sh.slice(5,7)-1, foc=val||(min&&min>TODAY?min:TODAY);
    var pop=document.createElement('div'); pop.className='ad-cal'; pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','Pick a date'); btn.parentNode.appendChild(pop); btn.setAttribute('aria-expanded','true');
    function iso(Y,M,Dd){ return Y+'-'+(M<9?'0':'')+(M+1)+'-'+(Dd<10?'0':'')+Dd; }
    function draw(fk){ var f1=new Date(Date.UTC(y,mo,1)), lead=(f1.getUTCDay()+6)%7, n=new Date(Date.UTC(y,mo+1,0)).getUTCDate(), h='';
      h+='<div class="ad-cal-h"><button type="button" class="ad-ib" data-m="-1" aria-label="Previous month">'+ic('back')+'</button><p aria-live="polite">'+f1.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})+'</p><button type="button" class="ad-ib" data-m="1" aria-label="Next month">'+ic('arr')+'</button></div>';
      h+='<div class="ad-cal-g"><div class="ad-cal-w" aria-hidden="true">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map(function(d){ return '<span>'+d+'</span>'; }).join('')+'</div><div class="ad-cal-d">';
      for(var i=0;i<lead;i++) h+='<span></span>';
      for(var d=1;d<=n;d++){ var s=iso(y,mo,d), dis=min&&s<min; h+='<button type="button" data-d="'+s+'"'+(dis?' disabled':'')+(s===val?' aria-pressed="true"':'')+(s===TODAY?' class="ad-today"':'')+' tabindex="'+(s===fk?0:-1)+'" aria-label="'+fd(s,{wd:1,long:1,y:1})+'">'+d+'</button>'; }
      pop.innerHTML=h+'</div></div>'; var fb=pop.querySelector('[data-d="'+fk+'"]')||pop.querySelector('[data-d]:not([disabled])'); if(fb){ fb.tabIndex=0; fb.focus(); } }
    function move(s,by){ var d=new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)+by)), k=d.toISOString().slice(0,10); y=d.getUTCFullYear(); mo=d.getUTCMonth(); draw(k); }
    function close(f){ pop.remove(); btn.removeAttribute('aria-expanded'); document.removeEventListener('pointerdown',outside,true); if(f) btn.focus(); }
    function outside(e){ if(!pop.contains(e.target)&&e.target!==btn&&!btn.contains(e.target)) close(); }
    pop.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; e.stopPropagation(); if(b.hasAttribute('data-m')){ mo+=+b.getAttribute('data-m'); if(mo<0){ mo=11; y--; } if(mo>11){ mo=0; y++; } draw(iso(y,mo,1)); pop.querySelector('[data-m="'+b.getAttribute('data-m')+'"]').focus(); return; } var v=b.getAttribute('data-d'); if(v){ pick(v); close(true); } });
    pop.addEventListener('keydown',function(e){ var b=e.target.closest('[data-d]'), K={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
      if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(true); return; }
      if(b&&K[e.key]){ e.preventDefault(); move(b.getAttribute('data-d'),K[e.key]); }
      else if(b&&(e.key==='PageUp'||e.key==='PageDown')){ e.preventDefault(); move(b.getAttribute('data-d'),e.key==='PageUp'?-28:28); } });
    document.addEventListener('pointerdown',outside,true); draw(foc); }

  /* ---------- Sign-ups for one workshop ----------
     Everyone is approved when they sign up. An admin can reject someone (they don't get the Google Meet link,
     the reminder email or emails sent from here) and approve them again. Remove takes someone off the list:
     they go to "Removed", where they can be put back. Email everyone writes to the approved people. */
  var rq='', rf='all', rfW='';
  function who(id){ return MEM[id]||{id:id,name:'Deleted account',email:'',stage:'',place:'',gone:1}; }
  function okd(r){ return r.st!=='no'; }
  function mailable(w){ return w.regs.filter(function(r){ return okd(r)&&MEM[r.m]; }); }
  function regsHTML(w){ if(rfW!==w.id){ rfW=w.id; rf='all'; rq=''; } w.trash=w.trash||[];
    w.left=w.left||[];
    if(!w.regs.length&&!w.trash.length&&!w.left.length) return '<div class="ad-card ad-none"><p>'+(w.status==='draft'?'Sign-ups open when you publish.':w.status==='cancelled'?'Nobody had signed up before it was cancelled.':happened(w)?'Nobody signed up for this one.':'No sign-ups yet. Share the link in the WhatsApp community to get the first ones.')+'</p></div>';
    var past=happened(w), c={}, no=w.regs.filter(function(r){ return !okd(r); }).length, ml=mailable(w).length;
    w.regs.forEach(function(r){ var s=who(r.m).stage; if(s) c[s]=(c[s]||0)+1; });
    var last=w.mails&&w.mails.length?w.mails[w.mails.length-1]:null;
    var h='<section class="ad-card ad-rg-n ad-rs"><dl><div><dt>Signed up</dt><dd>'+w.regs.length+'</dd><p>'+(no?(w.regs.length-no)+' approved · '+no+' rejected':'All approved')+(w.left.length?' · '+w.left.length+' cancelled':'')+'</p></div>'+
      (past||!(w.cap>=1)?'':'<div><dt>Spots left</dt><dd'+(spotsLeft(w)?'':' class="ad-dd-x"')+'>'+spotsLeft(w)+'</dd><p>'+(spotsLeft(w)?'of '+w.cap:'All '+w.cap+' are taken')+'</p></div>')+
      '<div><dt>'+(past?'Was on':'Starts')+'</dt><dd class="ad-dd-s">'+fd(w.date,{wd:1})+'</dd><p>'+ft(w.time)+' IST</p></div>'+'</dl>'+
      (w.regs.length?'<div class="ad-rs-w"><p class="ad-lb ad-lb-s">What they do</p><div class="ad-split" aria-hidden="true">'+STAGES.map(function(s){ return c[s[0]]?'<i style="flex:'+c[s[0]]+';background:'+s[2]+'"></i>':''; }).join('')+'</div><ul class="ad-key">'+STAGES.map(function(s){ return c[s[0]]?'<li><i style="background:'+s[2]+'"></i>'+s[1]+' <b>'+c[s[0]]+'</b></li>':''; }).join('')+'</ul></div>':'')+'</section>';
    h+='<div class="ad-rs-bar"><button type="button" class="ad-pill ad-pill-ink" data-act="mail"'+(ml?'':' disabled')+'>'+ic('mail')+'Email everyone</button>'+
      '<button type="button" class="ad-pill" data-act="csv">'+ic('dl')+'Download as a spreadsheet</button>'+
      '<button type="button" class="ad-pill" data-act="mails"'+(ml?'':' disabled')+'>'+ic('copy')+(ml===1?'Copy the email':'Copy all '+ml+' emails')+'</button>'+
      '<button type="button" class="ad-pill" data-act="was"'+(ml?'':' disabled')+'>'+ic('copy')+'Copy WhatsApp numbers</button>'+
      '<p class="ad-ns ad-rs-k">'+(ml?'Emails, copied addresses and copied numbers are for the '+(ml===1?'1 approved person':ml+' approved people')+'.'+(last?' Last email sent '+fd(last.at)+': “'+esc(last.sub)+'”.':''):'Nobody is approved, so there’s nobody to email.')+'</p></div>';
    h+='<div class="ad-card ad-tbw"><div class="ad-rg-h"><div class="ad-tabs" role="tablist" aria-label="Show" id="rTabs">'+rTabs(w)+'</div>'+
      '<label class="ad-srch">'+ic('search')+'<span class="sr">Search sign-ups</span><input class="ad-in" id="rq" type="search" placeholder="Name, email or number" value="'+esc(rq)+'" autocomplete="off"></label></div>'+
      '<p class="ad-ns ad-rg-note" id="rNote"></p><p class="sr" id="rqN" aria-live="polite"></p><div id="rList">'+regsRows(w)+'</div></div>';
    return h; }
  function rTabs(w){ var no=w.regs.filter(function(r){ return !okd(r); }).length;
    return [['all','Everyone',w.regs.length],['yes','Approved',w.regs.length-no],['no','Rejected',no],['left','Cancelled',(w.left||[]).length],['out','Removed',(w.trash||[]).length]].map(function(t){
      return '<button type="button" role="tab" aria-selected="'+(rf===t[0])+'" data-rf="'+t[0]+'">'+t[1]+' <span>'+t[2]+'</span></button>'; }).join(''); }
  function regsRows(w){ var q=rq.trim().toLowerCase(), out=rf==='out', lf=rf==='left', past=happened(w);
    var src=out?(w.trash||[]):lf?(w.left||[]):w.regs.filter(function(r){ return rf==='all'||(rf==='yes'?okd(r):!okd(r)); });
    function key(r){ return out?r.out:lf?r.cx:r.at; }
    var rows=src.map(function(r){ return {m:who(r.m),r:r}; }).filter(function(x){ return !q||(x.m.name+' '+x.m.email+' '+(x.r.wa||'')).toLowerCase().replace(/\s+/g,' ').indexOf(q)>-1||(q.replace(/\D/g,'').length>3&&(x.r.wa||'').replace(/\D/g,'').indexOf(q.replace(/\D/g,''))>-1); }).sort(function(a,b){ return key(a.r)<key(b.r)?1:-1; });
    setTimeout(function(){ var n=$('#rqN'), note=$('#rNote'); if(n) n.textContent=q?pl(rows.length,'match','matches'):'';
      if(note) note.textContent=out?'People you removed. They don’t count as signed up and don’t get any emails. Put someone back if it was a mistake.':
        lf?'People who cancelled their spot on the site. Their spot went back, and they don’t get the reminders. If they save a spot again, they show up as signed up.':
        past?'Rejected people are left out of the emails you send from here.':'Everyone is approved when they sign up. Rejected people don’t get the Google Meet link or the reminders.'; });
    if(!rows.length) return q?'<div class="ad-empty-b"><p class="ad-nt">Nobody matches “'+esc(rq.trim())+'”</p><p class="ad-ns">Check the spelling, or search by email or WhatsApp number instead.</p></div>'
      :'<div class="ad-empty-b"><p class="ad-nt">'+({all:'Nobody has signed up',yes:'Nobody is approved',no:'Nobody is rejected',left:'Nobody has cancelled their spot',out:'Nobody has been removed'})[rf]+'</p></div>';
    var dl=out?'Removed':lf?'Cancelled':'Signed up';
    return '<table class="ad-tb ad-tb-rg'+(lf?' ad-tb-lf':'')+'"><thead><tr><th scope="col">Name</th><th scope="col">What they do</th><th scope="col">WhatsApp</th><th scope="col">'+dl+'</th>'+(out||lf?'':'<th scope="col">Status</th>')+(lf?'':'<th scope="col"><span class="sr">Actions</span></th>')+'</tr></thead><tbody>'+rows.map(function(x){ var m=x.m, r=x.r, nm=esc(m.name);
      return '<tr><td data-l="Name">'+(m.gone?'<span class="ad-who ad-gone">'+av('?')+'<span><b>Deleted account</b><span class="ad-ns">They deleted their account after signing up</span></span></span>':'<button type="button" class="ad-who" data-m="'+m.id+'">'+av(m.name)+'<span><b>'+nm+'</b><span class="ad-ns">'+esc(m.email)+'</span></span></button>')+'</td>'+
        '<td data-l="What they do">'+(m.gone?'<span class="ad-ns">Not known</span>':esc(stageText(m)))+'</td>'+
        '<td data-l="WhatsApp" class="ad-td-wa">'+(r.wa&&!m.gone?'<span class="ad-wa">'+esc(r.wa)+'</span>':'<span class="ad-ns">'+(m.gone?'Deleted with the account':'Not given')+'</span>')+'</td>'+
        '<td data-l="'+dl+'">'+(out?fd(r.out)+(r.by?'<span class="ad-ns ad-td-s">by '+esc(first(whoIs(r.by))||r.by)+'</span>':''):lf?fd(r.cx)+'<span class="ad-ns ad-td-s">Signed up '+fd(r.at)+'</span>':fd(r.at))+'</td>'+
        (out||lf?'':'<td data-l="Status">'+(okd(r)?'<span class="ad-st ad-st-mint">Approved</span>':'<span class="ad-st ad-st-tom">Rejected</span>')+'</td>')+
        (lf?'':'<td class="ad-td-x">'+(out?'<button type="button" class="tl" data-back="'+esc(m.id)+'" aria-label="Put '+nm+' back on the list">Put back</button>'
          :(okd(r)?'<button type="button" class="tl" data-dec="no" data-r="'+esc(m.id)+'" aria-label="Reject '+nm+'">Reject</button>':'<button type="button" class="tl" data-dec="yes" data-r="'+esc(m.id)+'" aria-label="Approve '+nm+'">Approve</button>')+
           '<button type="button" class="tl ad-tl-mu" data-rmr="'+esc(m.id)+'" aria-label="Remove '+nm+' from this workshop">Remove</button>')+'</td>')+'</tr>'; }).join('')+'</tbody></table>'; }
  /* the editor keeps its own copy of the workshop; keep its sign-ups in step so saving the details doesn't undo these */
  function syncE(real){ if(E&&E.w.id===real.id){ E.w.regs=clone(real.regs); E.w.left=clone(real.left||[]); E.w.trash=clone(real.trash||[]); E.w.mails=clone(real.mails||[]); } }
  function redrawRegs(real,focusSel){ var y=scrollY; renderEd('people'); scrollTo(0,y); if(focusSel){ var f=$(focusSel); if(f) f.focus(); } }
  function regsH(w){ var real=W(w.id); real.trash=real.trash||[];
    function at(arr,id){ for(var i=0;i<arr.length;i++) if(arr[i].m===id) return i; return -1; }
    function after(fn,msg,undo,sel,op,inv){ fn(); syncE(real); redrawRegs(real,sel); op.wid=real.id; inv.wid=real.id; call('setSignup',op);
      toast(msg,undo?function(){ undo(); syncE(real); if(/\/people$/.test(location.hash)) redrawRegs(real); call('setSignup',inv); }:null); }
    return {input:function(e){ if(e.target.id==='rq'){ rq=e.target.value; $('#rList').innerHTML=regsRows(real); } },
      keydown:tabKeys,
      click:function(e){ var b=e.target.closest('[data-act],[data-m],[data-rmr],[data-rf],[data-dec],[data-back]'); if(!b) return;
        if(b.hasAttribute('data-rf')){ rf=b.getAttribute('data-rf'); $('#rTabs').innerHTML=rTabs(real); $('#rList').innerHTML=regsRows(real); var t=$('[data-rf="'+rf+'"]'); if(t) t.focus(); return; }
        if(b.hasAttribute('data-m')){ memberDrawer(b.getAttribute('data-m')); return; }
        if(b.hasAttribute('data-dec')){ var id=b.getAttribute('data-r'), yes=b.getAttribute('data-dec')==='yes', i=at(real.regs,id), r=real.regs[i], was=r.st, n=who(id).name;
          after(function(){ if(yes) delete r.st; else r.st='no'; },(yes?'Approved ':'Rejected ')+n,function(){ if(was) r.st=was; else delete r.st; },'[data-r="'+id+'"]',{e:r.e,to:yes?'yes':'no'},{e:r.e,to:was==='no'?'no':'yes'}); return; }
        if(b.hasAttribute('data-rmr')){ var id2=b.getAttribute('data-rmr'), i2=at(real.regs,id2), pos=$$('[data-rmr]',view).indexOf(b); if(i2<0) return;
          var r2=real.regs[i2]; after(function(){ real.regs.splice(i2,1); real.trash.push({m:r2.m,e:r2.e,at:r2.at,st:r2.st,wa:r2.wa,out:TODAY,by:ME}); },'Removed '+who(id2).name+'. They’re in Removed.',function(){ var k=at(real.trash,id2); if(k>-1) real.trash.splice(k,1); real.regs.splice(i2,0,r2); },null,{e:r2.e,to:'out'},{e:r2.e,to:'back',st:r2.st||''});
          var nx=$$('[data-rmr]',view)[pos]||$$('[data-rmr]',view)[pos-1]||$('#rq'); if(nx) nx.focus(); return; }
        if(b.hasAttribute('data-back')){ var id3=b.getAttribute('data-back'), k3=at(real.trash,id3), t3=real.trash[k3];
          after(function(){ real.trash.splice(k3,1); var r3={m:t3.m,e:t3.e,at:t3.at,wa:t3.wa}; if(t3.st) r3.st=t3.st; real.regs.push(r3); },who(id3).name+' is back on the list',function(){ var i=at(real.regs,id3); if(i>-1) real.regs.splice(i,1); real.trash.splice(k3,0,t3); },null,{e:t3.e,to:'back',st:t3.st||''},{e:t3.e,to:'out'}); return; }
        var a=b.getAttribute('data-act');
        if(a==='mail'){ mailDrawer(real); return; }
        if(a==='csv') csv([['Name','Email','WhatsApp','What they do','Signed up','Status']].concat(real.regs.filter(function(r){ return MEM[r.m]; }).map(function(r){ var m=MEM[r.m]; return [m.name,m.email,r.wa||'',stageText(m),r.at,okd(r)?'Approved':'Rejected']; })),slugify(real.cohort)+'-sign-ups.csv');
        if(a==='was'){ var wn=mailable(real).map(function(r){ return r.wa; }).filter(Boolean); copy(wn.join('\n'),'Copied '+pl(wn.length,'WhatsApp number')); }
        if(a==='mails'){ var ms=mailable(real).map(function(r){ return MEM[r.m].email; }); copy(ms.join(', '),'Copied '+pl(ms.length,'email')); } } }; }
  /* write one email to everyone approved. Sent by the site from the Cohorts address, one copy per person. */
  function mailDrawer(real){ var to=mailable(real), d={sub:'',msg:''}, sent=real.mails||[];
    var h='<div class="ad-drw-h"><span class="ad-drw-ic">'+ic('mail')+'</span><div><h2>Email everyone</h2><p class="ad-ns">To the '+(to.length===1?'1 approved person':to.length+' approved people')+' who signed up for '+esc(real.title)+'</p></div><button type="button" class="ad-ib ad-drw-x" data-x aria-label="Close">'+ic('x')+'</button></div>'+
      '<div class="ad-f"><label class="ad-lb" for="em-sub">Subject</label><input class="ad-in" id="em-sub" data-e="sub" autocomplete="off" placeholder="The recording is up"><p class="ad-msg" id="emm-sub" role="alert"></p></div>'+
      '<div class="ad-f"><label class="ad-lb" for="em-msg">Message</label><textarea class="ad-in ad-ta" id="em-msg" data-e="msg" rows="8" placeholder="Hi everyone,"></textarea><p class="ad-msg" id="emm-msg" role="alert"></p>'+
        '<p class="ad-help">It comes from Cohorts. Each person gets their own copy, so nobody sees the other addresses. Rejected and removed people don’t get it.</p></div>'+
      (sent.length?'<h3 class="ad-h3">Sent before</h3><ul class="ad-list">'+sent.slice().reverse().map(function(s){ return '<li><span>'+esc(s.sub)+'</span><span class="ad-ns">'+fd(s.at)+' · to '+pl(s.n,'person','people')+'</span></li>'; }).join('')+'</ul>':'')+
      '<div class="ad-drw-f"><button type="button" class="btn b-ink ad-save" data-act="send">Send to '+pl(to.length,'person','people')+'</button><button type="button" class="tl" data-x>Cancel</button></div>';
    openDrawer(h,{input:function(e){ var k=e.target.getAttribute('data-e'); if(k){ d[k]=e.target.value; var m=$('#emm-'+k); if(m) m.textContent=''; } },
      click:function(e){ var b=e.target.closest('[data-act="send"]'); if(!b) return; var bad='';
        if(!d.sub.trim()){ $('#emm-sub').textContent='Add a subject.'; bad=bad||'#em-sub'; }
        if(!d.msg.trim()){ $('#emm-msg').textContent='Write the message.'; bad=bad||'#em-msg'; }
        if(bad){ $(bad).focus(); return; }
        ask({title:'Send this email to '+pl(to.length,'person','people')+'?',body:'You can’t take an email back once it’s sent.',ok:'Send it'}).then(function(y){ if(!y) return; b.disabled=true; b.textContent='Sending…';
          call('broadcast',{wid:real.id,subject:d.sub.trim(),message:d.msg.trim()},true).then(function(r){ b.disabled=false; b.textContent='Send to '+pl(to.length,'person','people'); if(!r) return;
            real.mails=(real.mails||[]).concat([{sub:d.sub.trim(),at:TODAY,n:r.sent,by:ME}]); syncE(real); drwGuard=null; closeDrawer(true); redrawRegs(real); toast('Sent to '+pl(r.sent,'person','people')+(r.failed?'. '+pl(r.failed,'email')+' didn’t go through.':'')); }); }); } },
      function(){ return !!(d.sub.trim()||d.msg.trim()); });
    setTimeout(function(){ var f=$('#em-sub'); if(f) f.focus(); },60); }

  /* ---------- Members ---------- */
  var mq='', mf='all', ms='new', mn=30;
  function members(){
    if(!D.members.length){ view.innerHTML=head('Members')+'<div class="ad-card ad-none ad-none-b"><p class="ad-nt">Nobody has joined yet</p><p>People become members when they sign in on the site for the first time. They show up here with what they do, where they study or work, when they joined and the workshops they signed up for.</p></div>'; return; }
    var yes=D.members.filter(function(m){ return signedFor(m)>0; }).length;
    var h=head('Members','',('<button type="button" class="btn b-ink ad-btn" data-act="mcsv">Download as a spreadsheet<span class="ar">'+ic('dl')+'</span></button>'));
    h+='<div class="ad-card ad-tbw"><div class="ad-tb-h ad-tb-h3"><label class="ad-srch">'+ic('search')+'<span class="sr">Search members</span><input class="ad-in" id="mq" type="search" placeholder="Search by name, email, college or company" value="'+esc(mq)+'" autocomplete="off"></label>'+
      '<div class="ad-f"><label class="sr" for="mf">Show</label><select class="ad-in" id="mf">'+[['all','Everyone',D.members.length],['yes','Signed up for a workshop',yes],['no','Not signed up yet',D.members.length-yes]].concat(S.ws.filter(function(w){ return w.regs.length; }).sort(function(a,b){ return a.date<b.date?1:-1; }).map(function(w){ return ['w:'+w.id,'Signed up for '+w.cohort,w.regs.length]; })).concat([['Student','Students'],['Fresher','Freshers'],['Working','Working professionals'],['notify','Want emails about new workshops',D.members.filter(function(m){ return m.notify; }).length],['admin','Admins']]).map(function(o){ return '<option value="'+o[0]+'"'+(o[2]!=null?' data-hint="'+o[2]+'"':'')+(mf===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select></div>'+
      '<div class="ad-f"><label class="sr" for="ms">Sort</label><select class="ad-in" id="ms">'+[['new','Newest first'],['seen','Last seen'],['name','Name, A to Z']].map(function(o){ return '<option value="'+o[0]+'"'+(ms===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select></div></div>'+
      '<div class="ad-tb-nr"><p class="ad-ns ad-tb-n" id="mN" aria-live="polite"></p><button type="button" class="tl ad-tb-cp" data-act="mcopy">'+ic('copy')+'<span>Copy their emails</span></button></div><div id="mList"></div></div>';
    view.innerHTML=h; drawMembers();
    H.input=function(e){ if(e.target.id==='mq'){ mq=e.target.value; mn=30; drawMembers(); } };
    H.change=function(e){ if(e.target.id==='mf'){ mf=e.target.value; mn=30; drawMembers(); } if(e.target.id==='ms'){ ms=e.target.value; drawMembers(); } };
    H.click=function(e){ var b=e.target.closest('[data-m],[data-act]'); if(!b) return; if(b.hasAttribute('data-m')) memberDrawer(b.getAttribute('data-m'));
      else if(b.getAttribute('data-act')==='mclear'){ mq=''; mf='all'; members(); var q=$('#mq'); if(q) q.focus(); }
      else if(b.getAttribute('data-act')==='more'){ var from=mn; mn+=30; drawMembers(); var r=$$('#mList tbody tr')[from]; if(r){ var f=r.querySelector('button'); if(f) f.focus(); } }
      else if(b.getAttribute('data-act')==='mcopy'){ var em=memberList().map(function(m){ return m.email; }); copy(em.join(', '),'Copied '+pl(em.length,'email')+'. Paste them into Bcc.'); }
      else if(b.getAttribute('data-act')==='mcsv') csv([['Name','Email','WhatsApp','Signs in with','What they do','College or company','Emails about new workshops','Joined','Last seen','Workshops signed up for']].concat(memberList().map(function(m){ return [m.name,m.email,waOf(m.id),m.via||'',m.stage==='Working'?'Working professional':m.stage,m.place,m.notify?'Yes':'No',m.joined,m.seen,S.ws.filter(function(w){ return w.regs.some(function(r){ return r.m===m.id; }); }).map(function(w){ return w.cohort; }).join('; ')]; })),'cohorts-members.csv'); }; }
  /* the WhatsApp number they gave the last time they saved a spot ('' if they never have) */
  function waOf(id){ var best=null; S.ws.forEach(function(w){ w.regs.concat(w.left||[]).forEach(function(r){ if(r.m===id&&r.wa&&(!best||r.at>best.at)) best=r; }); }); return best?best.wa:''; }
  function signedFor(m){ return S.ws.filter(function(w){ return w.regs.some(function(r){ return r.m===m.id; }); }).length; }
  function memberList(){ var q=mq.trim().toLowerCase();
    return D.members.filter(function(m){ return (mf==='all'||(mf==='admin'?isAdmin(m.email):mf==='notify'?!!m.notify:mf==='yes'?signedFor(m)>0:mf==='no'?!signedFor(m):mf.indexOf('w:')===0?(W(mf.slice(2))||{regs:[]}).regs.some(function(r){ return r.m===m.id; }):m.stage===mf))&&(!q||(m.name+' '+m.email+' '+m.place).toLowerCase().indexOf(q)>-1); })
      .sort(function(a,b){ return ms==='name'?a.name.localeCompare(b.name):ms==='seen'?(a.seen<b.seen?1:-1):ms==='came'?signedFor(b)-signedFor(a):(a.joined<b.joined?1:a.joined>b.joined?-1:0); }); }
  function drawMembers(){ var all=memberList(), list=all.slice(0,mn);
    $('#mN').textContent=all.length===D.members.length?pl(all.length,'member'):pl(all.length,'member')+' of '+D.members.length;
    var cp=$('[data-act="mcopy"]'); cp.hidden=!all.length; cp.lastChild.textContent=all.length===1?'Copy their email':'Copy '+(all.length===D.members.length?'all '+all.length:'these '+all.length)+' emails';
    $('#mList').innerHTML=list.length?'<table class="ad-tb"><thead><tr><th scope="col">Name</th><th scope="col">What they do</th><th scope="col">Joined</th><th scope="col">Last seen</th><th scope="col">Signs in with</th></tr></thead><tbody>'+list.map(function(m){
      return '<tr><td data-l="Name"><button type="button" class="ad-who" data-m="'+m.id+'">'+av(m.name)+'<span><b>'+esc(m.name)+(isAdmin(m.email)?' <span class="ad-tag">Admin</span>':'')+'</b><span class="ad-ns">'+esc(m.email)+'</span></span></button></td><td data-l="What they do">'+esc(stageText(m))+'</td><td data-l="Joined">'+fd(m.joined)+'</td><td data-l="Last seen">'+ago(m.seen)+'</td><td data-l="Signs in with">'+esc(m.via||'—')+'</td></tr>'; }).join('')+'</tbody></table>'+
      (all.length>mn?'<button type="button" class="ad-more" data-act="more">Show '+Math.min(30,all.length-mn)+' more</button>':'')
      :'<div class="ad-empty-b"><p class="ad-nt">Nobody matches'+(mq.trim()?' “'+esc(mq.trim())+'”':'')+'</p><p class="ad-ns">Try a shorter search, or show everyone.</p><div class="ad-wk-a"><button type="button" class="tl" data-act="mclear">Show everyone</button></div></div>'; }
  function memberDrawer(id){ var m=MEM[id], ws=S.ws.filter(function(w){ return w.regs.some(function(r){ return r.m===id; }); }), cx=[];
    S.ws.forEach(function(w){ (w.left||[]).forEach(function(r){ if(r.m===id) cx.push({w:w,r:r}); }); });
    var h='<div class="ad-drw-h">'+av(m.name,'ad-av-l')+'<div><h2>'+esc(m.name)+'</h2><p class="ad-ns">'+esc(stageText(m))+'</p></div><button type="button" class="ad-ib ad-drw-x" data-x aria-label="Close">'+ic('x')+'</button></div>';
    h+='<dl class="ad-facts"><div><dt>Email</dt><dd>'+esc(m.email)+' <button type="button" class="tl" data-act="cm">'+ic('copy')+'Copy</button></dd></div>'+(waOf(id)?'<div><dt>WhatsApp</dt><dd>'+esc(waOf(id))+' <button type="button" class="tl" data-act="cw">'+ic('copy')+'Copy</button></dd></div>':'<div><dt>WhatsApp</dt><dd><span class="ad-ns">Not given yet. People add it when they save a spot.</span></dd></div>')+
      (m.via?'<div><dt>Signs in with</dt><dd>'+esc(m.via)+'</dd></div>':'')+'<div><dt>New workshops</dt><dd>'+(m.notify?'Emails them when one is announced':'<span class="ad-ns">Doesn’t want these emails</span>')+'</dd></div><div><dt>Joined</dt><dd>'+fd(m.joined,{y:1})+'</dd></div><div><dt>Last seen</dt><dd>'+ago(m.seen)+'</dd></div></dl>';
    h+='<h3 class="ad-h3">Workshops</h3>'+(ws.length?'<ul class="ad-list">'+ws.map(function(w){ var r=w.regs.filter(function(x){ return x.m===id; })[0]; return '<li><span>'+esc(w.title)+'</span><span class="ad-ns">Signed up '+fd(r.at)+(r.st==='no'?' · Rejected':'')+'</span></li>'; }).join('')+'</ul>':'<p class="ad-empty">Hasn’t signed up for one.</p>')+
      (cx.length?'<h3 class="ad-h3">Cancelled their spot</h3><ul class="ad-list">'+cx.map(function(x){ return '<li><span>'+esc(x.w.title)+'</span><span class="ad-ns">Cancelled '+fd(x.r.cx)+'</span></li>'; }).join('')+'</ul>':'');
    openDrawer(h,{click:function(e){ var b=e.target.closest('[data-act]'); if(!b) return; var a=b.getAttribute('data-act');
      if(a==='cm') copy(m.email,'Copied the email'); if(a==='cw') copy(waOf(id),'Copied the WhatsApp number'); }}); }

  /* ---------- Team ---------- */
  var tq='';
  function team(){ var h=head('Team','',('<button type="button" class="btn b-ink ad-btn" data-act="add">Add a person<span class="ar">'+ic('plus')+'</span></button>'));
    h+='<p class="ad-lead">Anyone here can be picked to teach a workshop. Their photo, name and role show on the workshop page.</p>';
    if(!S.team.length){ h+='<div class="ad-card ad-none ad-none-b"><p class="ad-nt">Nobody on the team yet</p><p>Add the people who teach. You need at least one before you can publish a workshop.</p></div>'; view.innerHTML=h; H.click=function(e){ if(e.target.closest('[data-act]')) personDrawer(''); }; return; }
    h+='<div class="ad-card ad-tbw"><div class="ad-tb-h"><label class="ad-srch">'+ic('search')+'<span class="sr">Search the team</span><input class="ad-in" id="tq" type="search" placeholder="Search by name, role or email" value="'+esc(tq)+'" autocomplete="off"></label></div>'+
      '<p class="ad-ns ad-tb-n" id="tN" aria-live="polite"></p><div id="tList"></div></div>'+
      '<p class="ad-foot">Removing someone from the team keeps them on the workshops they already taught.</p>';
    view.innerHTML=h; drawTeam();
    H.input=function(e){ if(e.target.id==='tq'){ tq=e.target.value; drawTeam(); } };
    H.click=function(e){ var b=e.target.closest('[data-t],[data-act]'); if(!b) return; if(b.hasAttribute('data-t')){ personDrawer(b.getAttribute('data-t')); return; }
      if(b.getAttribute('data-act')==='tclear'){ tq=''; team(); var q=$('#tq'); if(q) q.focus(); return; } personDrawer(''); }; }
  function drawTeam(){ var q=tq.trim().toLowerCase(), list=S.team.filter(function(t){ return !q||(t.name+' '+t.role+' '+t.email).toLowerCase().indexOf(q)>-1; });
    $('#tN').textContent=list.length===S.team.length?pl(list.length,'person','people'):pl(list.length,'person','people')+' of '+S.team.length;
    $('#tList').innerHTML=list.length?'<table class="ad-tb ad-tb-tm"><thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Taught</th><th scope="col"><span class="sr">Open</span></th></tr></thead><tbody>'+list.map(function(t){ var hosted=S.ws.filter(function(w){ return w.hosts.indexOf(t.key)>-1&&w.status!=='draft'; }).length;
      return '<tr class="ad-tr-go" data-t="'+t.key+'"><td data-l="Name"><button type="button" class="ad-who" data-t="'+t.key+'">'+photo(t,'ad-ph-s')+'<span><b>'+esc(t.name)+(isAdmin(t.email)?' <span class="ad-tag">Admin</span>':'')+'</b><span class="ad-ns">'+esc(t.email||'No email')+'</span></span></button></td><td data-l="Role">'+esc(t.role||'—')+'</td><td data-l="Taught">'+(hosted?pl(hosted,'workshop'):'<span class="ad-ns">Not yet</span>')+'</td><td class="ad-td-x">'+ic('chev','ad-tm-c')+'</td></tr>'; }).join('')+'</tbody></table>'
      :'<div class="ad-empty-b"><p class="ad-nt">Nobody matches “'+esc(tq.trim())+'”</p><p class="ad-ns">Search by a first name, or a role like Designer.</p><div class="ad-wk-a"><button type="button" class="tl" data-act="tclear">Show everyone</button></div></div>'; }
  function personDrawer(key,after){ after=after||team; var orig=key?T(key):{key:'',name:'',role:'',email:'',color:'#B9AAFF',photo:false}, t=clone(orig), base=JSON.stringify(t);
    function draw(){ var h='<div class="ad-drw-h">'+photo(t,'ad-ph-l')+'<div><h2>'+esc(t.name||'Add a person')+'</h2><p class="ad-ns">'+esc(t.role||'Their name, role and email')+'</p></div><button type="button" class="ad-ib ad-drw-x" data-x aria-label="Close">'+ic('x')+'</button></div>';
      h+='<div class="ad-f"><label class="ad-lb" for="p-name">Name</label><input class="ad-in" id="p-name" data-p="name" value="'+esc(t.name)+'" autocomplete="off"><p class="ad-msg" id="pm-name" role="alert"></p></div>'+
        '<div class="ad-f"><label class="ad-lb" for="p-role">Role</label><input class="ad-in" id="p-role" data-p="role" value="'+esc(t.role)+'" placeholder="Design Craft Lead" autocomplete="off"></div>'+
        '<div class="ad-f"><label class="ad-lb" for="p-email">Work email</label><input class="ad-in" id="p-email" data-p="email" type="email" value="'+esc(t.email)+'" placeholder="name@'+D.DOMAIN+'" autocomplete="off"><p class="ad-msg" id="pm-email" role="alert"></p></div>'+
        '<div class="ad-f"><p class="ad-lb" id="pcL">Colour behind their photo</p><div class="ad-sw" role="radiogroup" aria-labelledby="pcL">'+COLORS.map(function(c){ return '<label><input type="radio" name="pc" value="'+c[0]+'"'+(t.color===c[0]?' checked':'')+'><i style="--c:'+c[0]+'"></i><span>'+c[1]+'</span></label>'; }).join('')+'</div></div>'+
        '<div class="ad-f"><p class="ad-lb">Photo</p><label class="ad-act" for="p-ph" tabindex="0" role="button">'+ic('img')+'<span><b>'+(t.photo||t.photoData?'Change the photo':'Add a photo')+'</b><span class="ad-ns">A cut-out on a plain background, under 1 MB.</span></span></label><input type="file" class="sr" id="p-ph" accept="image/png,image/webp,image/jpeg" tabindex="-1"><p class="ad-msg" id="pm-ph" role="alert"></p></div>';
      h+='<div class="ad-drw-f"><button type="button" class="btn b-ink ad-save" data-act="save">'+(key?'Save':'Add to the team')+'</button><button type="button" class="tl" data-x>Cancel</button>'+(key?'<button type="button" class="tl ad-rmt" data-act="remove">Remove from the team</button>':'')+'</div>';
      var y=drw.scrollTop; openDrawer(h,handlers,function(){ return JSON.stringify(t)!==base; }); drw.scrollTop=y; }
    var handlers={input:function(e){ var k=e.target.getAttribute('data-p'); if(k){ t[k]=e.target.value; var m=$('#pm-'+k); if(m) m.textContent=''; } },
      change:function(e){ var el=e.target;
        if(el.name==='pc'){ t.color=el.value; $('.ad-drw-h .ad-ph').style.setProperty('--c',t.color); }
        if(el.id==='p-ph'&&el.files[0]){ var f=el.files[0]; if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ $('#pm-ph').textContent='Use a PNG, WebP or JPG photo.'; return; } if(f.size>1e6){ $('#pm-ph').textContent='This photo is '+size(f.size)+'. It needs to be under 1 MB.'; return; }
          var r=new FileReader(); r.onload=function(){ var im=new Image(); im.onload=function(){ var c=document.createElement('canvas'), s=Math.min(1,360/im.width); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s); c.getContext('2d').drawImage(im,0,0,c.width,c.height); t.photoData=c.toDataURL('image/webp',.85); t.up=true; draw();
            sendFile(f,'mentors',function(path){ t.photoUrl=path; delete t.up; },function(){ delete t.photoData; delete t.up; if(drw.open) draw(); }); }; im.src=r.result; }; r.readAsDataURL(f); } },
      click:function(e){ var b=e.target.closest('[data-act]'); if(!b) return;
        var a=b.getAttribute('data-act');
        if(a==='save'){ var bad=false; t.name=t.name.trim(); t.email=t.email.trim().toLowerCase();
          if(!t.name){ $('#pm-name').textContent='Add their name.'; bad=true; }
          if(!okMail(t.email)){ $('#pm-email').textContent='Add an email like name@'+D.DOMAIN; bad=true; }
          else if(S.team.some(function(x){ return x.email===t.email&&x.key!==key; })){ $('#pm-email').textContent='Someone on the team already has this email.'; bad=true; }
          if(bad){ var f=drw.querySelector('.ad-msg:not(:empty)'); if(f) f.previousElementSibling.focus(); return; }
          if(t.up){ toast('Wait for the photo to finish uploading, then save.'); return; }
          b.disabled=true;
          call('saveHost',{key:key,name:t.name,role:t.role,email:t.email,color:t.color,photoUrl:t.photoUrl||''},true).then(function(r){ b.disabled=false; if(!r) return;
            var i=S.team.indexOf(orig); if(!key||i<0) S.team.push(r.t); else S.team[i]=r.t;
            drwGuard=null; closeDrawer(true); after(); toast(key?'Saved':first(t.name)+' is on the team'); }); }
        if(a==='remove'){ var taught=S.ws.filter(function(w){ return w.hosts.indexOf(key)>-1; });
          ask({title:'Remove '+esc(t.name)+' from the team?',body:(taught.length?'They stay on the '+pl(taught.length,'workshop')+' they taught. ':'')+(isAdmin(orig.email)?'They’re still an admin until you remove them in Settings.':''),ok:'Remove from the team',red:true}).then(function(y){ if(!y) return;
            var i=S.team.indexOf(orig); S.team.splice(i,1); drwGuard=null; closeDrawer(true); after(); call('removeHost',{key:key});
            toast(first(orig.name)+' is off the team',function(){ S.team.splice(i,0,orig); after(); call('restoreHost',{key:key}); }); }); } } };
    draw(); }

  /* ---------- Settings ---------- */
  function addAdmin(e){ S.admins.push({email:e,added:TODAY,by:ME}); call('addAdmin',{email:e}); toast(e+' is an admin now',function(){ S.admins=S.admins.filter(function(a){ return a.email!==e; }); call('removeAdmin',{email:e}); if(/^#settings/.test(location.hash)) settings(); }); }
  function removeAdmin(e){ var i=-1, old=null; S.admins.forEach(function(a,j){ if(a.email===e){ i=j; old=a; } }); if(i<0) return; S.admins.splice(i,1); call('removeAdmin',{email:e});
    toast(e+' isn’t an admin any more',function(){ S.admins.splice(i,0,old); call('addAdmin',{email:e}); if(/^#settings/.test(location.hash)) settings(); }); }
  function settings(){
    var h=head('Settings');
    h+='<section class="ad-card ad-sec" id="set-adm"><div class="ad-sec-hd"><h2>Who can open admin</h2><p class="ad-help">Only these email addresses can open this page. Each of them can change everything here, including this list.</p></div>'+
      '<ul class="ad-adm">'+S.admins.map(function(a){ var n=whoIs(a.email), me=a.email===ME, last=S.admins.length===1;
        return '<li>'+av(n||a.email)+'<span class="ad-adm-t"><b>'+esc(n||a.email)+(me?' <span class="ad-tag">You</span>':'')+'</b><span class="ad-ns">'+(n?esc(a.email)+' · ':'')+(a.added?'Added '+fd(a.added,{y:1})+(a.by?' by '+esc(first(whoIs(a.by))||a.by):''):'On the starting list')+'</span></span>'+
          (me?'<span class="ad-ns ad-adm-n">You can’t remove yourself</span>':last?'<span class="ad-ns ad-adm-n">The last admin stays</span>':'<button type="button" class="tl" data-rma="'+esc(a.email)+'">Remove</button>')+'</li>'; }).join('')+'</ul>'+
      '<form class="ad-addm" id="admF" novalidate><label class="ad-lb" for="nm">Add an email</label><div class="ad-addm-r"><input class="ad-in" id="nm" type="email" placeholder="name@'+D.DOMAIN+'" autocomplete="off"><button class="btn b-ink ad-save">Add</button></div><p class="ad-msg" id="nmM" role="alert"></p><p class="ad-help">They get access the next time they sign in with this email. Any email works, not just '+D.DOMAIN+'.</p></form></section>';
    /* the WhatsApp group: the site's "Join the community" buttons, the workshop pages and the last step of the sign-up all use this link */
    h+='<section class="ad-card ad-sec" id="set-grp"><div class="ad-sec-hd"><h2>The WhatsApp group</h2><p class="ad-help">Every “Join the community” button on the site uses this link, and so does the last step of the sign-up. Change it if you start a new group.</p></div>'+
      '<form class="ad-addm" id="grpF" novalidate><label class="ad-lb" for="grp">Invite link</label><div class="ad-addm-r"><input class="ad-in" id="grp" type="url" value="'+esc(S.group||'')+'" placeholder="https://chat.whatsapp.com/…" spellcheck="false" autocomplete="off"><button class="btn b-ink ad-save">Save</button></div><p class="ad-msg" id="grpM" role="alert"></p>'+
      '<p class="ad-help">Copy it from WhatsApp: the group’s info, then Invite via link. '+(S.group?'<a class="tl" href="'+esc(S.group)+'" target="_blank" rel="noopener">Open the group'+ic('ext')+'</a>':'')+'</p></form></section>';
    view.innerHTML=h;
    H.input=function(e){ if(e.target.id==='nm') $('#nmM').textContent=''; if(e.target.id==='grp') $('#grpM').textContent=''; };
    H.submit=function(e){ e.preventDefault();
      if(e.target.id==='grpF'){ var g=$('#grp'), gv=g.value.trim(), gm=$('#grpM');
        if(!/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,}$/.test(gv)){ gm.textContent='That isn’t a WhatsApp group invite link. It looks like https://chat.whatsapp.com/AbCdEf123456'; g.focus(); return; }
        if(gv===S.group){ toast('That’s the link already in use'); return; }
        var was=S.group; S.group=gv; settings(); call('saveGroup',{link:gv}); toast('The site uses the new group link now',function(){ S.group=was; call('saveGroup',{link:was}); if(/^#settings/.test(location.hash)) settings(); }); return; }
      var i=$('#nm'), v=i.value.trim().toLowerCase(), m=$('#nmM');
      if(!okMail(v)){ m.textContent='That isn’t a full email address. It looks like name@'+D.DOMAIN; i.focus(); return; }
      if(isAdmin(v)){ m.textContent='This email is already on the list.'; i.focus(); return; }
      addAdmin(v); settings(); $('#nm').focus(); };
    H.click=function(e){ var b=e.target.closest('[data-rma]'); if(!b) return; var em=b.getAttribute('data-rma'), n=whoIs(em);
      ask({title:'Remove '+esc(n||em)+'?',body:'They won’t be able to open admin any more. You can add them again later.',ok:'Remove access',red:true}).then(function(y){ if(y){ removeAdmin(em); settings(); } }); };
  }

  /* ---------- Your profile (#profile): who you are here, how you show on workshop pages, your access, and Sign out ---------- */
  function profile(){
    var t=S.team.filter(function(x){ return x.email===ME; })[0], nm=t?t.name:(whoIs(ME)||ME.split('@')[0]), adm=S.admins.filter(function(a){ return a.email===ME; })[0];
    var taught=t?S.ws.filter(function(w){ return w.hosts.indexOf(t.key)>-1&&w.status!=='draft'; }).sort(function(a,b){ return a.date<b.date?1:-1; }):[];
    var h=head('Your profile');
    h+='<section class="ad-card ad-pf-id">'+(t?photo(t,'ad-ph-xl'):av(nm,'ad-av-xl'))+'<div class="ad-pf-who"><h2>'+esc(nm)+'</h2>'+(t&&t.role?'<p class="ad-pf-role">'+esc(t.role)+'</p>':'')+
      '<p class="ad-ns">'+esc(ME)+'</p><p class="ad-pf-tags"><span class="ad-tag">Admin</span>'+(t?'<span class="ad-tag">On the team</span>':'')+'</p></div></section>';
    /* how you show on the site: your Team entry. Editing it here opens the same form as Team. */
    h+='<section class="ad-card ad-sec" id="pf-team"><div class="ad-sec-hd"><h2>On workshop pages</h2><p class="ad-help">'+(t?'When you teach a workshop, the site shows your photo, name and role, as they are at the top of this page. They’re your entry in Team, so changing them here changes them there too.':'You’re not on the team, so you can’t be picked to teach a workshop. Add yourself if you’re going to teach.')+'</p></div>'+
      (t?'<p class="ad-pf-taught">'+(taught.length?'You’ve taught '+pl(taught.length,'workshop')+': '+and(taught.map(function(w){ return '<a class="tl" href="#w/'+w.id+'">'+esc(w.title)+'</a>'; }))+'.':'You haven’t taught a workshop yet.')+'</p>'+
        '<button type="button" class="btn b-ink ad-btn" data-act="edit">Change your photo, name or role<span class="ar">'+ic('arr')+'</span></button>'
       :'<button type="button" class="btn b-ink ad-btn" data-act="join">Add yourself to the team<span class="ar">'+ic('plus')+'</span></button>')+'</section>';
    h+='<section class="ad-card ad-sec" id="pf-adm"><div class="ad-sec-hd"><h2>Your access</h2><p class="ad-help">You can open admin because your email is on the admin list'+(adm?', since '+fd(adm.added,{y:1})+(adm.by?' (added by '+esc(first(whoIs(adm.by))||adm.by)+')':''):'')+'. Every admin can change everything here.</p></div>'+
      '<p class="ad-pf-note">You can’t remove yourself from the list. Another admin can, in Settings.</p><a class="tl ad-pf-link" href="#settings">See who can open admin'+ic('chev')+'</a></section>';
    h+='<section class="ad-card ad-sec" id="pf-out"><div class="ad-sec-hd"><h2>Sign out</h2><p class="ad-help">You sign in to admin with your Cohorts account, so this signs you out of the website too, on this browser.</p></div>'+
      '<button type="button" class="btn ad-save ad-pf-outb" data-act="out">Sign out</button></section>';
    view.innerHTML=h;
    H.click=function(e){ var b=e.target.closest('[data-act]'); if(!b) return; var a=b.getAttribute('data-act');
      if(a==='edit') personDrawer(t.key,profile);
      if(a==='join'){ personDrawer('',profile); var em=$('#p-email'); if(em){ em.value=ME; em.dispatchEvent(new Event('input',{bubbles:true})); } }
      if(a==='out') signOut(); };
  }

  /* ---------- start ---------- */
  route(false);
  return {signOut:signOut};
}
/* ---- app-menu.js ---- */
function startAppMenu(root, offs, signOut){
  var tb=root.querySelector('.tb .wrap'), nav=root.querySelector('.tb .nav'), me=root.querySelector('.tb .me');
  if(!tb||!nav||document.querySelector('.am-btn')) return;
  var btn=document.createElement('button');
  btn.type='button'; btn.className='am-btn'; btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','am-panel'); btn.setAttribute('aria-label','Menu');
  btn.innerHTML='<svg class="am-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg><svg class="am-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  tb.appendChild(btn);
  var panel=document.createElement('nav');
  panel.className='am-panel'; panel.id='am-panel'; panel.setAttribute('aria-label','Main');
  var items=[].map.call(nav.querySelectorAll('a'),function(a){
    return '<li><a href="'+a.getAttribute('href')+'"'+(a.hasAttribute('aria-current')?' aria-current="page"':'')+'>'+a.textContent+'</a></li>'; }).join('');
  var acc='', LBL=(me&&me.getAttribute('data-label'))||'Your account';
  if(me){ var nm=(document.getElementById('meName')||{}).textContent||'', av=(document.getElementById('meAv')||{}).textContent||'';
    acc='<a class="am-acc" href="'+me.getAttribute('href')+'"'+(me.hasAttribute('aria-current')||me.getAttribute('href')===location.hash?' aria-current="page"':'')+'><i aria-hidden="true">'+av+'</i><span>'+LBL+(nm?' · '+nm:'')+'</span></a>'; }
  /* Sign out is the menu's last row (CohortsSignOut is in assets/account-menu.js) */
  if(me) acc+='<button class="am-out" type="button">Sign out</button>';
  panel.innerHTML='<ul>'+items+'</ul>'+acc;
  root.appendChild(panel); offs.push(function(){ panel.remove(); btn.remove(); });
  /* the name and initial are filled in by the page after this runs: keep the account row in step */
  function who(){ var a=panel.querySelector('.am-acc'); if(!a) return; var nm=(document.getElementById('meName')||{}).textContent||'', av=(document.getElementById('meAv')||{}).textContent||'';
    a.querySelector('i').textContent=av; a.querySelector('span').textContent=LBL+(nm?' · '+nm:''); }
  if(me) who();
  function set(open,focusBtn){
    btn.setAttribute('aria-expanded',open?'true':'false'); btn.setAttribute('aria-label',open?'Close menu':'Menu');
    /* the menu opens 8px below the top bar's real bottom edge, so the bar never covers its rounded top */
    if(open){ var hb=(document.querySelector('.tb')||tb).getBoundingClientRect().bottom; panel.style.top=Math.round(Math.max(0,hb)+8)+'px'; panel.style.maxHeight='calc(100dvh - '+Math.round(Math.max(0,hb)+20)+'px)'; }
    panel.classList.toggle('on',open);
    if(open){ var f=panel.querySelector('a'); if(f) f.focus({preventScroll:true}); }
    else if(focusBtn) btn.focus({preventScroll:true});
  }
  btn.addEventListener('click',function(){ set(btn.getAttribute('aria-expanded')!=='true',true); });
  panel.addEventListener('click',function(e){ if(e.target.closest('a')) set(false); });
  panel.addEventListener('click',function(e){ if(e.target.closest('.am-out')) signOut(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&panel.classList.contains('on')) set(false,true); });
  document.addEventListener('pointerdown',function(e){ if(panel.classList.contains('on')&&!panel.contains(e.target)&&!btn.contains(e.target)) set(false); });
  addEventListener('resize',function(){ if(innerWidth>=900&&panel.classList.contains('on')) set(false); });
}
/* ---- account-menu.js ---- */
function startAccountMenu(root, offs, signOut){
  var D=document;

  function init(){
    var me=root.querySelector('.tb .me');
    if(!me||me.tagName!=='A'||D.getElementById('acm-pop')) return;
    var href=me.getAttribute('href')||'app-account.html', here=me.hasAttribute('aria-current'), LBL=me.getAttribute('data-label')||'Your account';
    /* on Your account itself the top bar leaves it out: that page has its own Sign out (assets/app-menu.css hides it) */
    if(here){ me.hidden=true; return; }

    /* the link becomes a button that opens the menu; its children (name, initial) move across, so the page can still update them by id */
    var btn=D.createElement('button');
    btn.type='button'; btn.className=me.className+' acm-btn'; btn.id='acm-btn';
    btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','acm-pop');
    if(here) btn.setAttribute('aria-current','page');
    while(me.firstChild) btn.appendChild(me.firstChild);
    btn.insertAdjacentHTML('beforeend','<svg class="acm-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>');
    function label(){ var nm=(btn.querySelector('span')||{}).textContent||''; btn.setAttribute('aria-label','Account menu'+(nm?', '+nm:'')); }
    label(); setTimeout(label,0);
    me.parentNode.replaceChild(btn,me);

    var pop=D.createElement('div');
    pop.className='acm-pop'; pop.id='acm-pop'; pop.hidden=true;
    pop.innerHTML='<a class="acm-i" href="'+href+'"'+(here?' aria-current="page"':'')+'>'+LBL+'</a>'+
      '<button class="acm-i acm-out" type="button">Sign out</button>';
    D.body.appendChild(pop); offs.push(function(){ pop.remove(); });

    /* its styles are in styles/design/menus.css */

    function items(){ return [].slice.call(pop.querySelectorAll('.acm-i')); }
    function place(){
      var r=btn.getBoundingClientRect(), w=pop.offsetWidth, vw=D.documentElement.clientWidth;
      var right=Math.max(12,vw-r.right); if(vw-right-w<12) right=Math.max(12,vw-12-w);
      pop.style.top=Math.round(r.bottom+8)+'px'; pop.style.right=Math.round(right)+'px';
    }
    var y0=0;
    function set(open,back){
      if(open===!pop.hidden) return;
      pop.hidden=!open; btn.setAttribute('aria-expanded',open?'true':'false');
      if(open){ place(); y0=scrollY; items()[0].focus({preventScroll:true}); }
      else if(back) btn.focus({preventScroll:true});
    }
    btn.addEventListener('click',function(){ set(pop.hidden,true); });
    pop.querySelector('.acm-out').addEventListener('click',function(){ set(false); signOut(); });
    pop.querySelector('a').addEventListener('click',function(){ set(false); });
    D.addEventListener('keydown',function(e){
      if(pop.hidden) return;
      var l=items(), i=l.indexOf(D.activeElement);
      if(e.key==='Escape'){ e.preventDefault(); set(false,true); }
      else if(e.key==='ArrowDown'){ e.preventDefault(); l[(i+1)%l.length].focus(); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); l[(i-1+l.length)%l.length].focus(); }
      else if(e.key==='Tab'&&((e.shiftKey&&i===0)||(!e.shiftKey&&i===l.length-1))){ e.preventDefault(); set(false,true); }
    });
    D.addEventListener('pointerdown',function(e){ if(!pop.hidden&&!pop.contains(e.target)&&!btn.contains(e.target)) set(false); });
    addEventListener('scroll',function(){ if(!pop.hidden&&Math.abs(scrollY-y0)>30) set(false); },{passive:true});
    addEventListener('resize',function(){ if(!pop.hidden) set(false); });
    /* coming back with the Back button: the menu is closed */
    addEventListener('pageshow',function(){ if(!pop.hidden) set(false); });
  }
  /* after the page's own scripts (and site-session.js) have built the top bar */
  init();
}

export function startAdmin(root, opts){
  var offs=[];
  /* record the window and document listeners the scripts add while they start */
  [window,document].forEach(function(t){ var orig=t.addEventListener;
    t.addEventListener=function(type,fn,o){ offs.push(function(){ t.removeEventListener(type,fn,o); }); return orig.call(t,type,fn,o); }; });
  var api=null;
  try{
    startDropdown(root,offs);
    api=startAdminView(root,opts,offs);
    var out=function(){ if(api) api.signOut(); };
    startAppMenu(root,offs,out);
    startAccountMenu(root,offs,out);
  } finally {
    delete window.addEventListener; delete document.addEventListener;
  }
  return function stop(){ offs.splice(0).forEach(function(f){ try{ f(); }catch(e){} }); };
}
