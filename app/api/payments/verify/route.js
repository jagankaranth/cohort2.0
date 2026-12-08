// POST /api/payments/verify — what Razorpay's checkout calls back with on
// success. The signature proves the payment; the Payments API double-checks
// the amount against the order we created. Only then is the order's row
// marked PAID and whatever it opens (₹149 pass, booking state) is applied.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { reviewAccess } from "@/lib/review/viewer";
import { configured, paymentSignatureValid } from "@/lib/payments/razorpay";
import { KINDS, applyPayment, completePayment } from "@/lib/payments/store";

// The row stored when the order was created says which KIND this is — and so
// how much money was supposed to move.
async function orderRow(orderId) {
  const sb = createAdminClient();
  const pass = await sb.from("review_passes").select("user_id").eq("order_id", String(orderId)).maybeSingle();
  if (pass.data) return { kind: "REVIEW_PASS", userId: pass.data.user_id };
  const booked = await sb
    .from("booking_payments")
    .select("user_id, kind, booking_id")
    .eq("order_id", String(orderId))
    .maybeSingle();
  if (booked.data) return { kind: booked.data.kind === "INTENT" ? "BOOK_INTENT" : "BOOK_BALANCE", userId: booked.data.user_id };
  return null;
}

export async function POST(req) {
  const { user } = await reviewAccess();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (!configured())
    return NextResponse.json({ error: "Payments aren't set up on this server yet." }, { status: 503 });

  const body = await req.json().catch(() => ({}));
  const orderId = body?.razorpay_order_id;
  const paymentId = body?.razorpay_payment_id;
  const signature = body?.razorpay_signature;
  if (!orderId || !paymentId || !signature)
    return NextResponse.json({ error: "The checkout didn't send what we need." }, { status: 422 });

  const row = await orderRow(orderId);
  if (!row) return NextResponse.json({ error: "Unknown order." }, { status: 404 });
  if (!user.isDev && row.userId && row.userId !== user.id)
    return NextResponse.json({ error: "That order belongs to another account." }, { status: 403 });

  const valid = await paymentSignatureValid({
    orderId,
    paymentId,
    signature,
    amountPaise: KINDS[row.kind].amountPaise,
  });
  if (!valid) return NextResponse.json({ error: "The payment didn't pass verification." }, { status: 400 });

  const outcome = await completePayment(orderId, paymentId);
  if (!outcome) return NextResponse.json({ error: "Unknown order." }, { status: 404 });
  await applyPayment(outcome);
  return NextResponse.json({
    ok: true,
    kind: outcome.kind,
    already: Boolean(outcome.already),
    bookingId: outcome.bookingId || null,
  });
}
