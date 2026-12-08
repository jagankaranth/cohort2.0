"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { startChat } from "@/components/login/chatEngine";

const MARK = (
  <svg viewBox="14 18 92 96" aria-hidden="true">
    <g transform="rotate(-4 60 88)">
      <path className="lf" d="M34.2 82L25 108L52.6 82Z" strokeWidth="7" strokeLinejoin="round" />
      <rect className="lf" x="14" y="18" width="92" height="70" rx="30.8" strokeWidth="0" />
      <g className="le"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2" /><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2" /></g>
    </g>
  </svg>
);

const COMPOSER =
  '<input class="sr" id="user" type="text" name="username" autocomplete="username" tabindex="-1" aria-hidden="true">' +
  '<p class="note" id="note" role="alert" hidden></p>' +
  '<div class="field empty" id="field"><input id="inp" name="answer" spellcheck="false" autocapitalize="off">' +
  '<span class="caps" id="caps" hidden>Caps Lock is on</span>' +
  '<button class="show" id="show" type="button" hidden aria-pressed="false">Show</button>' +
  '<button class="send" id="send" type="submit"><span class="sr">Send</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
  '<div class="below" id="below"></div>';

export default function LoginChat({ mode, next, back, past, whatsapp, name, email }) {
  const root = useRef(null);
  useEffect(() => startChat(root.current, { mode, next, past, whatsapp, name, email }), [mode, next, past, whatsapp, name, email]);

  return (
    <div className="pg-login" data-bg="mint" data-look="b" ref={root}>
      <section className="poster" aria-label="About Cohorts">
        <Link className="lock" href="/" aria-label="Cohorts home">{MARK}<span className="lw">cohorts<small className="lby">by rockpaperscissors</small></span></Link>
        <div className="pstage" id="pstage" aria-live="polite" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
      </section>
      <div className="app">
        <header className="top">
          <Link className="lock" href="/" aria-label="Cohorts home">{MARK}<span className="lw">cohorts<small className="lby">by rockpaperscissors</small></span></Link>
          <a className="back" id="back" href={back} data-short="Back">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            <span id="backT">Back to the site</span>
          </a>
        </header>
        <main className="thread" id="thread" role="log" aria-live="polite" aria-label="Log in or sign up" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
        {/* The engine owns everything inside the composer (input type, focus, buttons), so React renders it once and leaves it. */}
        <form className="composer" id="composer" noValidate autoComplete="on" hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: COMPOSER }} />
      </div>
    </div>
  );
}
