import type { APIRoute } from "astro";
import sharp from "sharp";
import { getAdminSessionToken, verifyAdminSession, getOrderWithItems } from "@lib/admin";
import { getSiteSettings } from "@lib/settings";
import { buildPlainOrderReceiptPdf } from "@lib/receiptPdf";

// Plain, customer-safe order PDF -- order number/date, payment method,
// items, totals, thank-you line. No status, no payment reference, no
// customer block, no refund history: this is the one shape that could ever
// safely be shown to or sent to a customer. See receipt-full.pdf.ts for the
// admin-only, full-detail counterpart used by the order page's own
// "Download PDF" button.
export const GET: APIRoute = async ({ params, request }) => {
  const sessionToken = getAdminSessionToken(request);
  const sessionData = await verifyAdminSession(sessionToken);

  if (!import.meta.env.DEV && !sessionData) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { "Content-Type": "application/json" },
    });
  }

  const { id: orderId } = params;
  if (!orderId) {
    return new Response(JSON.stringify({ error: "Order ID is required" }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }

  const order = await getOrderWithItems(orderId);
  if (!order) {
    return new Response(JSON.stringify({ error: "Order not found" }), {
      status: 404, headers: { "Content-Type": "application/json" },
    });
  }

  const siteSettings = await getSiteSettings();

  // Prefers the admin-uploaded logo (Settings -> Branding) if one has been
  // set, falling back to this site's existing real wordmark logo file (same
  // file Header.astro's light-background header already shows). Fetched
  // over HTTP from this same running server, same approach cosmetics.ke/
  // store-template use for their own admin-uploaded logos.
  let logo: Buffer | null = null;
  try {
    const origin = new URL(request.url).origin;
    const logoRes = await fetch(`${origin}${siteSettings.logoUrl || "/images/logo.png"}`);
    if (logoRes.ok) {
      const rawLogo = Buffer.from(await logoRes.arrayBuffer());
      // pdfkit's doc.image() only decodes JPEG/PNG. An admin-uploaded logo is
      // always re-encoded to webp by mediaStorage.ts, which pdfkit can't read
      // -- normalise to PNG here regardless of the source format so the logo
      // renders whether it came from an upload or the static fallback.
      logo = await sharp(rawLogo).png().toBuffer();
    }
  } catch {
    // Logo is cosmetic -- never fail the PDF over it.
  }

  const pdf = await buildPlainOrderReceiptPdf(siteSettings.siteName, order, order.items, logo);

  return new Response(pdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${siteSettings.siteName.replace(/["\\]/g, "")} Receipt #${order.orderNumber.replace(/["\\]/g, "")}.pdf"`,
    },
  });
};
