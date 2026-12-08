// Server only. Razorpay API calls and signature checks. No SDK — the Orders
// API is one POST, and the checkout modal gets its key handed to it by our
// own server rather than a NEXT_PUBLIC_ variable.

import { createHmac, timingSafeEqual } from "crypto";

export const configured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const authHeader = () =>
  "Basic " +
  Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");

export async function createOrder({ amountPaise, receipt, notes }) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: authHeader() },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", ...{ receipt, notes } }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error?.description || `Razorpay order failed (${res.status})`);
  return body;
}

// The browser callback proves itself: HMAC(order_id|payment_id, key_secret)
// must equal the checkout's signature. Also confirms with the Payments API
// that the money matches the order we created, not one a caller made up.
export async function paymentSignatureValid({ orderId, paymentId, signature, amountPaise }) {
  const secret = process.env.RAZORPAY_KEY_SECRET || "";
  if (!secret || !orderId || !paymentId) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const given = String(signature || "");
  const match =
    given.length === expected.length &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(given));
  if (!match) return false;
  const res = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
    headers: { Authorization: authHeader() },
  });
  const body = await res.json().catch(() => ({}));
  return (
    res.ok &&
    body.order_id === orderId &&
    body.status === "captured" &&
    Number(body.amount) === Number(amountPaise)
  );
}

export function webhookSignatureValid(rawBody, headerSignature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  if (!secret || !headerSignature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const given = String(headerSignature || "");
  return given.length === expected.length && timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}
