"use client";

import Link from "next/link";
import AppShell from "@/components/app/AppShell";
import { BACK } from "@/components/app/bits";
import { AR } from "@/components/site/bits";

export default function MissingWorkshop({ viewer }) {
  return (
    <AppShell page="myws" viewer={viewer} current="workshops">
      <Link className="tl ws-back" href="/me/workshops">{BACK}All workshops</Link>
      <div className="rhead"><h1 className="disp" tabIndex={-1}>Workshop not <span className="it">found.</span></h1></div>
      <section className="card ws-nf">
        <p className="ws-p" style={{ marginTop: 0 }}>We can’t find that workshop. Here are the ones we have.</p>
        <div className="acts"><Link className="btn b-ink" href="/me/workshops">All workshops{AR}</Link></div>
      </section>
    </AppShell>
  );
}
