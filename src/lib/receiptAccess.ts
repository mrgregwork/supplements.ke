import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../../server/db";
import { orders } from "@shared/schema";

/**
 * Every order gets one, stable, random access token -- lazily created the
 * first time it's needed (the admin opens the Send Receipt panel) rather
 * than at checkout, since most orders never need a shareable link at all.
 * Not time-limited: a receipt link being reusable indefinitely is the same
 * tradeoff a plain emailed receipt already has.
 */
export async function getOrCreateReceiptToken(orderId: string, existingToken: string | null): Promise<string> {
  if (existingToken) return existingToken;
  const token = randomBytes(24).toString("hex");
  await db.update(orders).set({ receiptToken: token }).where(eq(orders.id, orderId));
  return token;
}

/**
 * Guards the public /receipt/[id] page and /api/receipt/[id].pdf -- both
 * unauthenticated, so this token is the only thing standing between a link
 * and someone else's order. A 48-char random hex token has no meaningful
 * timing side channel for a human adversary (this guards a receipt, not a
 * password), so a plain string compare is fine.
 */
export async function verifyReceiptToken(orderId: string, token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  const [order] = await db.select({ receiptToken: orders.receiptToken }).from(orders).where(eq(orders.id, orderId));
  return !!order?.receiptToken && order.receiptToken === token;
}
