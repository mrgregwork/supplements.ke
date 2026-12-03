import type { APIRoute } from "astro";
import { getAdminSessionToken, verifyAdminSession, getOrderWithItems } from "@lib/admin";
import { getSiteSettings } from "@lib/settings";
import { buildPlainOrderReceiptPdf } from "@lib/receiptPdf";
import { getReceiptLogo } from "@lib/receiptLogo";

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
  // file Header.astro's light-background header already shows). Read
  // directly from storage rather than fetched back over HTTP from this same
  // server -- see src/lib/receiptLogo.ts for why.
  const logo = await getReceiptLogo(siteSettings.logoUrl);

  const pdf = await buildPlainOrderReceiptPdf(siteSettings.siteName, order, order.items, logo);

  return new Response(pdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${siteSettings.siteName.replace(/["\\]/g, "")} Receipt #${order.orderNumber.replace(/["\\]/g, "")}.pdf"`,
    },
  });
};
