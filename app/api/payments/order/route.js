// POST /api/payments/order — create a Razorpay order for one of the app's
// payments. Everything a checkout modal needs comes back from here, so the
// browser never has to hold a Razorpay key of its own.
//
//   { kind: "REVIEW_PASS" }                        → ₹149 extra review
//   { kind: "BOOK_INTENT", bookingId }             → ₹1 when sending a request
//   { kind: "BOOK_BALANCE", bookingId }            → ₹249 after a time is fixed
//
// Who it belongs to comes from the session.

import { NextResponse } from "next/server";
import { reviewAccess } from "@/lib/review/viewer";
import { configured, createOrder } from "@/lib/payments/razorpay";
import {
  KINDS,
  bookingOrderHurdle,
  newOrderRecord,
} from "@/lib/payments/store";
import { REVIEW_PRICE_INR } from "@/lib/review/content";

export async function POST(req) {
  const { user } = await reviewAccess();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (!configured())
    return NextResponse.json(
      { error: "The Razorpay API key isn't set on this server yet — payments aren't live." },
      { status: 503 }
    );
  if (user.isDev)
    return NextResponse.json({ error: "Payments are recorded against real accounts." }, { status: 422 });

  const { kind, bookingId } = await req.json().catch(() => ({}));
  const spec = KINDS[kind];
  if (!spec) return NextResponse.json({ error: "Unknown payment." }, { status: 422 });
  if (kind !== "REVIEW_PASS" && !bookingId)
    return NextResponse.json({ error: "This booking hasn't gone through yet." }, { status: 422 });
  if (kind !== "REVIEW_PASS") {
    const hurdle = await bookingOrderHurdle(kind, user, bookingId);
    if (hurdle) return NextResponse.json({ error: hurdle }, { status: 422 });
  }

  const meta = user.user_metadata || {};
  const preview =
    kind === "REVIEW_PASS"
      ? "Extra portfolio review — ₹" + REVIEW_PRICE_INR
      : kind === "BOOK_INTENT"
        ? "1:1 call — confirming your request"
        : "1:1 call — paying for the session";

  let order;
  try {
    order = await createOrder({
      amountPaise: spec.amountPaise,
      receipt: `${kind}·${bookingId ? bookingId + "·" : ""}${user.id.slice(0, 8)}`,
      notes: { user_id: user.id, kind, booking_id: String(bookingId || "") },
    });
  } catch (err) {
    console.error("[payments] Order:", err.message);
    return NextResponse.json({ error: "Razorpay isn't answering right now. Try again in a bit." }, { status: 502 });
  }

  const record = await newOrderRecord(kind, user, order.id, bookingId);
  if (!record)
    return NextResponse.json(
      { error: "Payments aren't set up on this server yet — run supabase/payments.sql." },
      { status: 503 }
    );

  const email = user.isDev ? "" : user.email || "";
  return NextResponse.json({
    keyId: process.env.RAZORPAY_KEY_ID,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    description: preview,
    prefill: { name: meta.name || meta.full_name || "", email },
  });
}

/* GET /api/payments/order — a read-only peek the pay buttons use on mount:
   whether payments are live on this server. No secrets, no side effects. */
export async function GET() {
  return NextResponse.json({ ready: configured() });
}
