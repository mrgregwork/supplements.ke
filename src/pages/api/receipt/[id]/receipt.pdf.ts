import type { APIRoute } from "astro";
import { getOrderWithItems } from "@lib/admin";
import { verifyReceiptToken } from "@lib/receiptAccess";
import { getSiteSettings } from "@lib/settings";
import { buildPlainOrderReceiptPdf } from "@lib/receiptPdf";
import { getReceiptLogo } from "@lib/receiptLogo";

// The public counterpart to /api/admin/orders/[id]/receipt.pdf -- no admin
// session, gated entirely by the `t` token (see src/lib/receiptAccess.ts).
// This is what the public /receipt/[id] page's own Download button hits, and
// what a WhatsApp-shared receipt link ultimately resolves to. Deliberately a
// separate route from the admin one rather than one route with a bypass flag,
// so the two auth models (staff session vs. per-order token) never get mixed
// up in one place. Ported from cosmetics.ke's own api/receipt/[id]/receipt.pdf.ts.
export const GET: APIRoute = async ({ params, request }) => {
  const { id: orderId } = params;
  const token = new URL(request.url).searchParams.get("t");

  if (!orderId || !(await verifyReceiptToken(orderId, token))) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404, headers: { "Content-Type": "application/json" },
    });
  }

  const order = await getOrderWithItems(orderId);
  if (!order) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404, headers: { "Content-Type": "application/json" },
    });
  }

  const siteSettings = await getSiteSettings();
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
