import type { APIRoute } from "astro";
import { z } from "zod";
import { getAdminSessionToken, verifyAdminSession, getOrderWithItems, updateOrderCustomer } from "@lib/admin";
import { addOrderNote } from "@lib/orderNotes";

// Lets an admin correct a typo'd customer name/email/phone on an order after
// the fact -- edits this order's own snapshot only (orders.email/phone and
// shippingAddress.firstName/lastName), never the shared customers table. See
// updateOrderCustomer in @lib/admin for why. Ported from cosmetics.ke.
const bodySchema = z.object({
  firstName: z.string().trim().max(100),
  lastName: z.string().trim().max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).nullable(),
});

export const PUT: APIRoute = async ({ params, request }) => {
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
    return new Response(JSON.stringify({ error: "Enter a valid name, email and phone" }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }

  const order = await getOrderWithItems(orderId);
  if (!order) {
    return new Response(JSON.stringify({ error: "Order not found" }), {
      status: 404, headers: { "Content-Type": "application/json" },
    });
  }

  const { firstName, lastName, email, phone } = parsed.data;
  const updated = await updateOrderCustomer(orderId, { firstName, lastName, email, phone: phone || null });
  if (!updated) {
    return new Response(JSON.stringify({ error: "Order not found" }), {
      status: 404, headers: { "Content-Type": "application/json" },
    });
  }

  const adminEmail = sessionData?.admin?.email || "dev@local";
  await addOrderNote(orderId, "Customer details updated by admin", adminEmail);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200, headers: { "Content-Type": "application/json" },
  });
};
