// POST /api/payments/webhook — Razorpay calls here even when the user closes
// the tab before the checkout's callback lands. Same recording as /verify,
// proven by the webhook signature over the raw body instead. Configure the
// endpoint in the Razorpay dashboard with a webhook secret that matches
// RAZORPAY_WEBHOOK_SECRET.

import { NextResponse } from "next/server";
import { webhookSignatureValid } from "@/lib/payments/razorpay";
import { applyPayment, completePayment } from "@/lib/payments/store";

export async function POST(req) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature");
  if (!webhookSignatureValid(raw, sig))
    return NextResponse.json({ error: "Bad signature" }, { status: 401 });

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad body" }, { status: 400 });
  }

  const payment = event?.payload?.payment?.entity;
  if (!payment?.order_id) return NextResponse.json({ ok: true });
  if (event.event !== "payment.captured")
    return NextResponse.json({ ok: true, ignored: event.event });

  const outcome = await completePayment(payment.order_id, payment.id);
  if (!outcome) return NextResponse.json({ ok: true, unknown: true });
  await applyPayment(outcome);
  return NextResponse.json({ ok: true, kind: outcome.kind });
}
