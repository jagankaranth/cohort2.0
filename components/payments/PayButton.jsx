'use client';
// One button for every payment on the site (/review's ₹149 pass, the 1:1
// call's ₹1 and ₹249). It asks this app's own server for an order, opens the
// Razorpay checkout modal, and — if the modal reports captured — asks the
// server to verify. The server, not this event, is the source of truth; the
// webhook route closes the gap when the tab dies mid-payment.
import React, { useEffect, useState } from 'react';

let scriptPromise = null;
function loadCheckout() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = resolve;
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error("Couldn't load the payment box. Check your connection and try again."));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

export default function PayButton({
  kind,
  bookingId = '',
  label,
  busyLabel = 'Opening payment…',
  className = 'btn go lg',
  onPaid,
  children,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Payments stay visible even before the server has a Razorpay key; this
  // learns the truth on mount so the missing key is said out loud up front.
  const [ready, setReady] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch('/api/payments/order')
      .then((r) => r.json())
      .then((j) => {
        if (alive && typeof j.ready === 'boolean') setReady(j.ready);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function open() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/payments/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, bookingId: bookingId || undefined }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error || "Couldn't start the payment.");
      await loadCheckout();
      const rz = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'RPS Community',
        description: order.description || '',
        prefill: order.prefill || {},
        theme: { color: '#111111' },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (p) => {
          const check = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(p),
          });
          const body = await check.json().catch(() => ({}));
          setBusy(false);
          if (!check.ok) {
            setError(
              body.error ||
                'Payment succeeded, but confirming it just now failed — we reconcile automatically, so this may fix itself.'
            );
            return;
          }
          onPaid && onPaid(body);
        },
      });
      rz.open();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={open} disabled={busy}>
        {busy ? busyLabel : label}
      </button>
      {children}
      {!ready && <p className="hint">No Razorpay API key on this server yet — payments aren’t live.</p>}
      {error && (
        <p className="hint err" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
