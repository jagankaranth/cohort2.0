"use client";

import { fmt } from "@/lib/cohorts/format";

/* "Add to calendar": an .ics file for the workshop. No DTEND on purpose (the design doesn't state how long it runs). */
export function downloadIcs(w) {
  const z = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cohorts//Workshop//EN", "BEGIN:VEVENT",
    `UID:${w.slug}@cohorts.rockpaperscissors.studio`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(new Date(w.start))}`,
    `SUMMARY:Cohorts workshop: ${w.title.replace(/\.$/, "")}`,
    "DESCRIPTION:Live on Google Meet. We send the link the day before\\, by email and on WhatsApp.",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `cohorts-workshop-${fmt(w.start, { day: "2-digit" })}-${fmt(w.start, { month: "short" }).toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
