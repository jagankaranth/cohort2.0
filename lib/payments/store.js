// Server only. Which payment can be made, and what a successful one means.
//
// KINDS
//   REVIEW_PASS   ₹149  — one extra review run, used when the day's free ones
//                         are gone. Recorded in review_passes and consumed at
//                         the review it paid for.
//   BOOK_INTENT     ₹1  — paid when a 1:1 request is sent, before any time
//                         is fixed. Booking stays NEW; the team still
//                         confirms on WhatsApp.
//   BOOK_BALANCE  ₹249  — paid in-app once the booking is CONFIRMED. Marks
//                         the booking PAID (Supabase bucket store, or the
//                         engine — whichever is keeping bookings).
//
// Every store function resolves rather than throws; a missing table (the SQL
// file not run yet) degrades to "not allowed", never to "paid for nothing".

import { createAdminClient } from "@/lib/supabase/server";
import { CALL_INTENT_INR, MENTORING_PRICE_INR, REVIEW_PRICE_INR } from "@/lib/review/content";
import { listBookings, updateBooking } from "@/lib/review/bookings-store";

const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

export const KINDS = {
  REVIEW_PASS: { amountPaise: REVIEW_PRICE_INR * 100 },
  BOOK_INTENT: { amountPaise: CALL_INTENT_INR * 100 },
  BOOK_BALANCE: { amountPaise: MENTORING_PRICE_INR * 100 },
};

function admin() {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

const now = () => new Date().toISOString();

/* --------------------------------------------------------- order creation */

export async function newOrderRecord(kind, user, orderId, bookingId = "") {
  const sb = admin();
  if (!sb) return null;
  const table = kind === "REVIEW_PASS" ? "review_passes" : "booking_payments";
  const row = {
    user_id: user.id,
    order_id: orderId,
    ...(kind === "REVIEW_PASS"
      ? {}
      : { booking_id: String(bookingId), kind: kind === "BOOK_INTENT" ? "INTENT" : "BALANCE" }),
  };
  const { data, error } = await sb.from(table).insert(row).select().single();
  if (error) {
    if (!MISSING_TABLE.has(error.code)) console.error(`[payments] Could not record ${kind} order:`, error.message);
    return null;
  }
  return data;
}

/* Whether someone may start this order: whose the booking is, what state it is
   in, and what they've paid for it already. Returns a plain message to show,
   or null when the order may go ahead. */
export async function bookingOrderHurdle(kind, user, bookingId) {
  const sb = admin();
  if (!sb) return "Payments aren't set up on this server yet.";
  const kindCol = kind === "BOOK_INTENT" ? "INTENT" : "BALANCE";
  const { data: paid, error } = await sb
    .from("booking_payments")
    .select("id")
    .eq("user_id", user.id)
    .eq("booking_id", String(bookingId || ""))
    .eq("kind", kindCol)
    .eq("status", "PAID")
    .limit(1);
  if (error && !MISSING_TABLE.has(error.code)) console.error("[payments]", error.message);
  if (paid?.length) return kind === "BOOK_INTENT" ? "The ₹1 confirmation is already paid." : "This call is already paid.";

  const { bookings } = await listBookings(user.id);
  const booking = (bookings || []).find((b) => b.id === String(bookingId));
  if (!booking) return "No such booking on your account.";
  if (kind === "BOOK_INTENT") {
    if (booking.status !== "NEW") return "Time's being confirmed — the ₹249 is what remains.";
    return null;
  }
  if (booking.status !== "CONFIRMED") return "We'll ask for the ₹249 once your time is confirmed.";
  return null;
}

/* ------------------------------------------------------------- ₹149 passes */

export async function unusedPass(userId) {
  const sb = admin();
  if (!sb) return null;
  const { data, error } = await sb
    .from("review_passes")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "PAID")
    .is("report_id", null)
    .order("created_at")
    .limit(1);
  if (error) {
    if (!MISSING_TABLE.has(error.code)) console.error("[payments] Could not look for a pass:", error.message);
    return null;
  }
  return data?.[0]?.id || null;
}

export async function passesLeft(userId) {
  const sb = admin();
  if (!sb) return 0;
  const { count, error } = await sb
    .from("review_passes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "PAID")
    .is("report_id", null);
  if (error) return 0;
  return count || 0;
}

export async function markPassUsed(passId, reportId) {
  const sb = admin();
  if (!sb) return;
  const { error } = await sb
    .from("review_passes")
    .update({ report_id: String(reportId), used_at: now(), updated_at: now() })
    .eq("id", passId);
  if (error) console.error("[payments] Could not spend the pass:", error.message);
}

/* ------------------------------------------------------ completing a payment */

/* Idempotent: the browser callback and the webhook may both arrive, either
   twice. Flips the order's row to PAID exactly once and says which side effect
   applies — { kind, bookingId?, passId?, already } — or null for an unknown
   order. Kind values (with _BOOK) look like the KINDS above. */
export async function completePayment(orderId, paymentId) {
  for (const table of ["review_passes", "booking_payments"]) {
    const sb = admin();
    if (!sb) return null;
    const { data: row, error } = await sb.from(table).select("*").eq("order_id", orderId).maybeSingle();
    if (error) {
      if (!MISSING_TABLE.has(error.code)) console.error(`[payments] ${table} lookup:`, error.message);
      continue;
    }
    if (!row) continue;
    if (row.status === "PAID") return toOutcome(table, row, true);
    const { data: got } = await sb
      .from(table)
      .update({ status: "PAID", payment_id: String(paymentId), updated_at: now() })
      .eq("order_id", orderId)
      .eq("status", "CREATED")
      .select()
      .maybeSingle();
    if (got) return toOutcome(table, got, false);
    // Marked PAID by a concurrent callback between the read and the update.
    return toOutcome(table, row, true);
  }
  return null;
}

function toOutcome(table, row, already) {
  if (table === "review_passes") {
    return { kind: "REVIEW_PASS", passId: row.id, userId: row.user_id, already };
  }
  const kind = row.kind === "INTENT" ? "BOOK_INTENT" : "BOOK_BALANCE";
  return { kind, bookingId: row.booking_id, userId: row.user_id, already };
}

/* Side effects. The row itself is already PAID; this is what the money opens.
   Safe to run repeatedly. */
export async function applyPayment(rec) {
  if (!rec?.bookingId) return;
  if (rec.kind === "BOOK_BALANCE") {
    await updateBooking(rec.bookingId, { status: "PAID" });
  } else if (rec.kind === "BOOK_INTENT") {
    await updateBooking(rec.bookingId, { note: "₹1 paid via Razorpay — time pending confirmation" });
  }
}

/* What the app shows about one booking's payments. */
export async function bookingPaymentState(userId, bookingId) {
  const sb = admin();
  if (!sb) return { intentPaid: false, balancePaid: false };
  const { data, error } = await sb
    .from("booking_payments")
    .select("kind, status")
    .eq("user_id", userId)
    .eq("booking_id", String(bookingId || ""));
  if (error) return { intentPaid: false, balancePaid: false };
  const by = (k) => (data || []).some((r) => r.kind === k && r.status === "PAID");
  return { intentPaid: by("INTENT"), balancePaid: by("BALANCE") };
}
