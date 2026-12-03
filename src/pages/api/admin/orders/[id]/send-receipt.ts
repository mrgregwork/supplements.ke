import type { APIRoute } from "astro";
import { z } from "zod";
import { getAdminSessionToken, verifyAdminSession, getOrderWithItems, updateOrderEmail } from "@lib/admin";
import { sendOrderReceiptEmail } from "../../../../../../server/email";
import { addOrderNote } from "@lib/orderNotes";

// Emails an on-demand receipt for this order -- used from the order page's
// "Send Receipt" panel. Lets the admin resend to a different address than
// the one on file (e.g. a mistyped checkout email), saving it onto the order
// for next time, same as the WhatsApp/download options living in the same
// panel. Ported from cosmetics.ke's own send-receipt.ts, adapted to this
// site's throwing (not {sent,error}-returning) email functions.
const bodySchema = z.object({ email: z.string().email() });

export const POST: APIRoute = async ({ params, request }) => {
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

  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: "Enter a valid email address" }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }
  const to = parsed.data.email.trim();

  const order = await getOrderWithItems(orderId);
  if (!order) {
    return new Response(JSON.stringify({ error: "Order not found" }), {
      status: 404, headers: { "Content-Type": "application/json" },
    });
  }

  try {
    await sendOrderReceiptEmail({
      to,
      orderNumber: order.orderNumber,
      currency: order.currency,
      total: order.total,
      items: order.items.map((item) => ({ productName: item.productName, quantity: item.quantity, totalPrice: item.totalPrice })),
      paymentMethod: order.paymentMethod,
      mpesaReceiptNumber: order.mpesaReceiptNumber,
      cardReference: order.cardReference,
      createdAt: order.createdAt,
      subtotal: order.subtotal,
      tax: order.tax,
      shipping: order.shipping,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || "Could not send the receipt email" }), {
      status: 502, headers: { "Content-Type": "application/json" },
    });
  }

  if (to !== order.email) {
    await updateOrderEmail(orderId, to);
  }

  const adminEmail = sessionData?.admin?.email || "dev@local";
  await addOrderNote(orderId, `Receipt emailed to ${to}`, adminEmail);

  return new Response(JSON.stringify({ ok: true, email: to }), {
    status: 200, headers: { "Content-Type": "application/json" },
  });
};
