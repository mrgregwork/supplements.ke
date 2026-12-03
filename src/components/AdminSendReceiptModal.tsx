import { useState, useRef } from "react";

interface Props {
  orderId: string;
  orderNumber: string;
  email: string;
  phone: string | null;
  total: number;
  currency: string;
  receiptUrl: string;
  siteName: string;
}

// Same digits-in/254-out normalisation as checkout's own phone handling --
// duplicated rather than shared since one runs server-side at checkout and
// this one runs client-side in the browser.
function toWhatsappPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

// The order header's "Send Receipt" button, replacing what used to be a bare
// "Download PDF" text link easy to mistake for plain text. Bundles all three
// ways to get a receipt to a customer -- email, WhatsApp, download -- into
// one panel, ported from cosmetics.ke's own Send Receipt feature.
export default function AdminSendReceiptModal({ orderId, orderNumber, email, phone, total, currency, receiptUrl, siteName }: Props) {
  const [open, setOpen] = useState(false);
  const mouseDownOnBackdrop = useRef(false);
  const [receiptEmail, setReceiptEmail] = useState(email);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [whatsappError, setWhatsappError] = useState("");

  async function handleSendEmail() {
    setSending(true);
    setError("");
    setSentTo("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/send-receipt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: receiptEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send the receipt");
      setSentTo(data.email);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function handleSendWhatsapp() {
    setWhatsappError("");
    const waPhone = phone ? toWhatsappPhone(phone) : null;
    if (!waPhone) {
      setWhatsappError("No valid phone number on file for this order");
      return;
    }
    const amountLabel = `${currency} ${total.toLocaleString()}`;
    const text = `Hi, here is your receipt for order ${orderNumber} (${amountLabel}) from ${siteName}: ${receiptUrl}`;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-primary text-primary-foreground px-4 py-1.5 rounded-lg text-sm font-medium hover:opacity-90 transition"
      >
        Send Receipt
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onMouseDown={(e) => { mouseDownOnBackdrop.current = e.target === e.currentTarget; }}
          onClick={(e) => { if (mouseDownOnBackdrop.current && e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="bg-card border rounded-lg p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold mb-1">Send receipt</h2>
            <p className="text-sm text-muted-foreground mb-4">Order #{orderNumber}</p>

            {error && <p className="text-red-600 dark:text-red-400 text-sm mb-3">{error}</p>}
            {sentTo && <p className="text-green-700 dark:text-green-400 text-sm mb-3">Receipt emailed to {sentTo}.</p>}

            <div className="mb-5">
              <label className="block text-sm font-medium mb-1">Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  autoComplete="email"
                  value={receiptEmail}
                  onChange={(e) => setReceiptEmail(e.target.value)}
                  placeholder="customer@email.com"
                  className="flex-1 border rounded-md px-3 py-2 text-sm bg-background"
                />
                <button
                  type="button"
                  onClick={handleSendEmail}
                  disabled={sending || !receiptEmail.trim()}
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
              {receiptEmail.trim() !== email && (
                <p className="text-xs text-muted-foreground mt-1">Sending to a different address will save it on this order.</p>
              )}
            </div>

            <div className="border-t pt-4 space-y-2">
              <p className="text-sm font-medium">Or send it via WhatsApp</p>
              <p className="text-xs text-muted-foreground">
                Opens WhatsApp with a link to this receipt already filled in — just hit send.
              </p>
              {whatsappError && <p className="text-red-600 dark:text-red-400 text-xs">{whatsappError}</p>}
              <div className="flex gap-2 pt-1">
                {/* The full admin detail PDF (status), same download the old
                    plain "Download PDF" header link gave, now just living
                    inside this panel. The public/WhatsApp link above points
                    at the plain, customer-safe PDF instead -- see
                    receipt-full.pdf.ts vs receipt.pdf.ts. */}
                <a
                  href={`/api/admin/orders/${orderId}/receipt-full.pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center bg-muted border shadow-sm rounded-md py-2 text-sm font-semibold hover:bg-muted/70 transition"
                >
                  Download PDF
                </a>
                {phone ? (
                  <button
                    type="button"
                    onClick={handleSendWhatsapp}
                    className="flex-1 text-center bg-muted border shadow-sm rounded-md py-2 text-sm font-semibold hover:bg-muted/70 transition"
                  >
                    Send via WhatsApp
                  </button>
                ) : (
                  <button type="button" disabled className="flex-1 bg-muted border rounded-md py-2 text-sm font-semibold opacity-50">
                    No phone on file
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full mt-5 bg-muted border shadow-sm rounded-md py-2 text-sm font-semibold hover:bg-muted/70 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
