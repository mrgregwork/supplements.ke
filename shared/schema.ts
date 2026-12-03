import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, timestamp, boolean, jsonb, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================
// CUSTOMERS (OTP-based authentication)
// ============================================
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").unique(),
  phone: text("phone").unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;

// ============================================
// OTP CODES (for passwordless login)
// ============================================
export const otpCodes = pgTable("otp_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  identifier: text("identifier").notNull(), // email or phone
  code: text("code").notNull(),
  type: text("type").notNull(), // 'email' or 'sms'
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertOtpCodeSchema = createInsertSchema(otpCodes).omit({
  id: true,
  createdAt: true,
});

export type InsertOtpCode = z.infer<typeof insertOtpCodeSchema>;
export type OtpCode = typeof otpCodes.$inferSelect;

// ============================================
// SESSIONS (for authenticated users)
// ============================================
export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").notNull().references(() => customers.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

// ============================================
// ADMIN USERS (password-based for simplicity)
// ============================================
export const adminUsers = pgTable("admin_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  // 'admin' (default, full access) or 'staff' (Products-only, see
  // src/middleware.ts -- the one place that actually enforces this).
  role: text("role").default("admin").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAdminUserSchema = createInsertSchema(adminUsers).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;
export type AdminUser = typeof adminUsers.$inferSelect;

// ============================================
// ADMIN SESSIONS
// ============================================
export const adminSessions = pgTable("admin_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminId: varchar("admin_id").notNull().references(() => adminUsers.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAdminSessionSchema = createInsertSchema(adminSessions).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminSession = z.infer<typeof insertAdminSessionSchema>;
export type AdminSession = typeof adminSessions.$inferSelect;

// ============================================
// SITE SETTINGS (admin-configurable)
// ============================================
export const siteSettings = pgTable("site_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value"),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSiteSettingSchema = createInsertSchema(siteSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertSiteSetting = z.infer<typeof insertSiteSettingSchema>;
export type SiteSetting = typeof siteSettings.$inferSelect;

// ============================================
// NAVIGATION MENU ITEMS
// ============================================
export const navigationItems = pgTable("navigation_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  label: text("label").notNull(),
  href: text("href").notNull(),
  parentId: varchar("parent_id"), // For mega menu dropdowns
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  openInNewTab: boolean("open_in_new_tab").default(false).notNull(),
  icon: text("icon"), // Optional icon name
  description: text("description"), // For mega menu item descriptions
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertNavigationItemSchema = createInsertSchema(navigationItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertNavigationItem = z.infer<typeof insertNavigationItemSchema>;
export type NavigationItem = typeof navigationItems.$inferSelect;

// ============================================
// HOMEPAGE CONTENT SECTIONS
// ============================================
export const homepageContent = pgTable("homepage_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  section: text("section").notNull().unique(), // 'hero', 'stats', 'seo_content'
  content: jsonb("content").$type<Record<string, any>>().default({}).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertHomepageContentSchema = createInsertSchema(homepageContent).omit({
  id: true,
  updatedAt: true,
});

export type InsertHomepageContent = z.infer<typeof insertHomepageContentSchema>;
export type HomepageContent = typeof homepageContent.$inferSelect;

// ============================================
// CATEGORIES
// ============================================
export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  longDescription: text("long_description"),
  heroImage: text("hero_image"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

// ============================================
// SUBCATEGORIES
// ============================================
export const subcategories = pgTable("subcategories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull(),
  categoryId: varchar("category_id").notNull().references(() => categories.id),
  name: text("name").notNull(),
  description: text("description"),
  longDescription: text("long_description"),
  // Card image for "browse by need" hub pages. Whatever is set here wins, so a
  // manually uploaded photo always overrides a generated one.
  heroImage: text("hero_image"),
  /** Alt text for heroImage. Falls back to the target page's H1 when empty. */
  heroImageAlt: text("hero_image_alt"),
  // One-sentence, pain-to-solution line shown on those cards. Kept separate
  // from description, which is long-form HTML for the subcategory page itself
  // and far too long for a card.
  cardExcerpt: text("card_excerpt"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSubcategorySchema = createInsertSchema(subcategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSubcategory = z.infer<typeof insertSubcategorySchema>;
export type Subcategory = typeof subcategories.$inferSelect;

// ============================================
// BRAND SUBCATEGORIES
// ============================================
// Brand pages behave like category pages, so they can have subcategory pages
// beneath them (e.g. /brand/olay/serums/). The candidate pages are derived
// automatically from the catalogue (any brand + subcategory pair that has
// products), so nothing has to be created by hand — but a page only goes live
// once there's a row here with isActive, which keeps unreviewed combinations out
// of the index. Optional overrides let a specific page get its own copy and SEO.
export const brandSubcategories = pgTable("brand_subcategories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  brandSlug: text("brand_slug").notNull(),
  brandName: text("brand_name").notNull(),
  subcategorySlug: text("subcategory_slug").notNull(),
  subcategoryName: text("subcategory_name").notNull(),
  // Overrides — all optional; the page falls back to generated copy when unset
  heading: text("heading"),
  description: text("description"),
  longDescription: text("long_description"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  brandSubUnique: unique().on(table.brandSlug, table.subcategorySlug),
}));

export const insertBrandSubcategorySchema = createInsertSchema(brandSubcategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBrandSubcategory = z.infer<typeof insertBrandSubcategorySchema>;
export type BrandSubcategory = typeof brandSubcategories.$inferSelect;

// ============================================
// ATTRIBUTE DEFINITIONS (admin-defined specs)
// ============================================
export const attributeDefinitions = pgTable("attribute_definitions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  dataType: text("data_type").notNull().default("text"),
  unit: text("unit"),
  isFilterable: boolean("is_filterable").default(true).notNull(),
  isRequired: boolean("is_required").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  categoryId: varchar("category_id"),
  subcategoryId: varchar("subcategory_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAttributeDefinitionSchema = createInsertSchema(attributeDefinitions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAttributeDefinition = z.infer<typeof insertAttributeDefinitionSchema>;
export type AttributeDefinition = typeof attributeDefinitions.$inferSelect;

// ============================================
// PRODUCTS (e-commerce focused)
// ============================================
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  longDescription: text("long_description"),
  benefit: text("benefit"),
  price: real("price").notNull(),
  originalPrice: real("original_price"),
  currency: text("currency").default("USD").notNull(),
  images: jsonb("images").$type<string[]>().default([]).notNull(),
  brand: text("brand"),
  sku: text("sku"),
  categoryId: varchar("category_id").references(() => categories.id),
  subcategoryId: varchar("subcategory_id").references(() => subcategories.id),
  categorySlug: text("category_slug").notNull(),
  subcategorySlug: text("subcategory_slug"),
  attributes: jsonb("attributes").$type<{attributeId: string; name: string; value: string; slug: string}[]>().default([]).notNull(),
  tags: jsonb("tags").$type<string[]>().default([]).notNull(),
  additionalCategoryIds: jsonb("additional_category_ids").$type<string[]>().default([]).notNull(),
  additionalSubcategoryIds: jsonb("additional_subcategory_ids").$type<string[]>().default([]).notNull(),
  inStock: boolean("in_stock").default(true).notNull(),
  featured: boolean("featured").default(false).notNull(),
  status: text("status").default("active").notNull(),
  // Search-engine indexing gate. Defaults to false so new products are noindex
  // until deliberately released — product pages are rolled out to Google in
  // small batches rather than several hundred at once.
  indexable: boolean("indexable").default(false).notNull(),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  // Who added this product -- null for everything that existed before this
  // column did. This is what lets a 'staff' admin_users row delete only the
  // products it personally created (enforced in the products API routes,
  // not here); staff can still edit any product regardless of this field.
  createdBy: varchar("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
  // Who last saved this product, set on every PUT (products/[id].ts) --
  // unlike createdBy, this is overwritten on each edit, so it only ever
  // reflects the most recent save. Added after a real incident on
  // cosmetics.ke/supplements.co.ke: a staff account marked a large batch of
  // pre-existing products Out of Stock, and the only way to confirm that
  // was correlating admin_users.created_at against products.updated_at by
  // hand. This makes that directly attributable going forward.
  updatedBy: varchar("updated_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// ============================================
// CART ITEMS
// ============================================
export const cartItems = pgTable("cart_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull(), // anonymous session for guests
  customerId: varchar("customer_id").references(() => customers.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCartItemSchema = createInsertSchema(cartItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type CartItem = typeof cartItems.$inferSelect;

// ============================================
// ORDERS
// ============================================
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderNumber: text("order_number").notNull().unique(),
  customerId: varchar("customer_id").references(() => customers.id),
  email: text("email").notNull(),
  phone: text("phone"),
  status: text("status").notNull().default("pending"), // pending, confirmed, processing, shipped, delivered, cancelled -- fulfilment only, separate from paymentStatus below
  subtotal: real("subtotal").notNull(),
  tax: real("tax").default(0).notNull(),
  shipping: real("shipping").default(0).notNull(),
  total: real("total").notNull(),
  currency: text("currency").default("KES").notNull(),
  shippingAddress: jsonb("shipping_address").$type<{
    firstName: string;
    lastName: string;
    address1: string;
    address2?: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
  }>(),
  notes: text("notes"),
  // Added with the E-Payments (M-Pesa/Paystack) checkout integration --
  // see shared/checkoutFinalize.ts and docs/PAYMENT_INTEGRATION.md.
  paymentMethod: text("payment_method"), // 'mpesa' | 'card' | 'cod'
  paymentStatus: text("payment_status").notNull().default("awaiting_payment"), // awaiting_payment | paid | failed
  gatewayTransactionId: text("gateway_transaction_id"),
  mpesaReceiptNumber: text("mpesa_receipt_number"),
  cardReference: text("card_reference"),
  // Opaque random token gating the public, no-login /receipt/[id] page and
  // its PDF route -- see src/lib/receiptAccess.ts. Lazily created the first
  // time an admin opens the Send Receipt panel, not at checkout.
  receiptToken: text("receipt_token"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// ============================================
// PENDING ORDERS (checkout staging, before a gateway payment confirms)
// ============================================
export const pendingOrders = pgTable("pending_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Generated at checkout/init.ts time and sent to E-Payments as the M-Pesa
  // accountReference / Paystack reference instead of the raw `id` above --
  // a customer's M-Pesa confirmation SMS shows this value as the "account",
  // and a raw UUID there reads as broken/suspicious to a real payer. Reused
  // as-is for the real order's orderNumber at finalize time (see
  // checkoutFinalize.ts), so the SMS reference and the order confirmation
  // always match. See docs/PAYMENT_INTEGRATION.md.
  orderCode: text("order_code"),
  customerId: varchar("customer_id").references(() => customers.id),
  email: text("email").notNull(),
  phone: text("phone"),
  shippingAddress: jsonb("shipping_address").$type<{
    firstName: string;
    lastName: string;
    address1: string;
    address2?: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
  }>(),
  notes: text("notes"),
  // Snapshot of the cart at checkout time -- finalize never needs to re-read
  // a cart that may already be cleared.
  items: jsonb("items").$type<{
    productId: string;
    productName: string;
    productImage: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[]>().notNull(),
  subtotal: real("subtotal").notNull(),
  tax: real("tax").default(0).notNull(),
  shipping: real("shipping").default(0).notNull(),
  total: real("total").notNull(),
  currency: text("currency").default("KES").notNull(),
  paymentMethod: text("payment_method").notNull(), // 'mpesa' | 'card'
  gatewayTransactionId: text("gateway_transaction_id"),
  mpesaReceiptNumber: text("mpesa_receipt_number"),
  cardReference: text("card_reference"),
  status: text("status").notNull().default("pending"), // pending | confirmed | failed
  gatewayMessage: text("gateway_message"),
  orderId: varchar("order_id").references(() => orders.id),
  // A row that's still 'pending' with no order_id after a while is an
  // abandoned pre-order -- added to cart, never paid for -- has no name, phone or
  // notes of its own, so these two track staff follow-up directly on it (see
  // src/lib/abandonedCheckouts.ts). Both independent: contacted doesn't imply
  // dismissed, and either can be undone.
  // Set when staff manually resolve an abandoned pre-order that didn't convert
  // (drops it off the active list without deleting the record).
  abandonedDismissedAt: timestamp("abandoned_dismissed_at"),
  // Set when staff have already reached out about this abandoned pre-order --
  // separate from abandonedDismissedAt: this one keeps the item showing (it is
  // just a note), until it's actually dismissed or converts.
  abandonedContactedAt: timestamp("abandoned_contacted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PendingOrder = typeof pendingOrders.$inferSelect;
export type InsertPendingOrder = typeof pendingOrders.$inferInsert;

// ============================================
// ORDER ITEMS
// ============================================
export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  productName: text("product_name").notNull(),
  productImage: text("product_image"),
  quantity: integer("quantity").notNull(),
  unitPrice: real("unit_price").notNull(),
  totalPrice: real("total_price").notNull(),
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
});

export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItems.$inferSelect;

// ============================================
// REFUND REQUESTS (manual request-and-track workflow)
// ============================================
// E-Payments has no API-key-authenticated refund endpoint for this merchant
// (only a dashboard-session one) and no M-Pesa B2C disbursement is
// configured, so this is deliberately NOT a gateway integration -- no code
// here ever calls out to E-Payments to move money. It is a bookkeeping and
// accountability tool: staff request a refund, send the money back
// themselves out of band (M-Pesa, bank transfer, etc.), then mark the
// request fulfilled with proof. Ported from shopusa.co.ke's own refund
// workflow, which uses the identical model for the identical reason.
export const refundRequests = pgTable("refund_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  amount: real("amount").notNull(),
  reason: text("reason").notNull(),
  // Null means "whole order" / a custom amount not tied to specific line
  // items. Snapshotted from order_items at request time rather than storing
  // live references, so this stays accurate even if an item is later edited.
  items: jsonb("items").$type<{
    orderItemId: string;
    productName: string;
    quantity: number;
    totalPrice: number;
  }[]>(),
  status: text("status").notNull().default("requested"), // requested | fulfilled | cancelled
  requestedByEmail: text("requested_by_email").notNull(),
  fulfilledByEmail: text("fulfilled_by_email"),
  fulfilledAt: timestamp("fulfilled_at"),
  fulfillmentReference: text("fulfillment_reference"),
  fulfillmentNote: text("fulfillment_note"),
  cancelledByEmail: text("cancelled_by_email"),
  cancelledAt: timestamp("cancelled_at"),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertRefundRequestSchema = createInsertSchema(refundRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertRefundRequest = z.infer<typeof insertRefundRequestSchema>;
export type RefundRequest = typeof refundRequests.$inferSelect;

// ============================================
// ORDER NOTES (manual staff notes, admin-facing only)
// ============================================
// Same model as shopusa.co.ke's order_events table, scaled down to just the
// one thing this single-admin storefront actually needs: a free-text note
// an admin can leave on an order (e.g. "called the customer, they confirmed
// the address"), timestamped and attributed. ShopUSA's version also logs
// automatic events (fulfilled, payment confirmed, etc.) because it drives
// staff-attribution reporting across many employees -- not needed here.
export const orderNotes = pgTable("order_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  createdByEmail: text("created_by_email").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type OrderNote = typeof orderNotes.$inferSelect;

// ============================================
// RELATIONS
// ============================================
export const categoriesRelations = relations(categories, ({ many }) => ({
  subcategories: many(subcategories),
  products: many(products),
}));

export const subcategoriesRelations = relations(subcategories, ({ one, many }) => ({
  category: one(categories, {
    fields: [subcategories.categoryId],
    references: [categories.id],
  }),
  products: many(products),
}));

export const productsRelations = relations(products, ({ one }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  subcategory: one(subcategories, {
    fields: [products.subcategoryId],
    references: [subcategories.id],
  }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
  cartItems: many(cartItems),
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  customer: one(customers, {
    fields: [sessions.customerId],
    references: [customers.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  customer: one(customers, {
    fields: [cartItems.customerId],
    references: [customers.id],
  }),
  product: one(products, {
    fields: [cartItems.productId],
    references: [products.id],
  }),
}));

// ============================================
// BLOG POSTS
// ============================================
export const blogCategories = pgTable("blog_categories", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  // Both are rich HTML, sanitized on write in the admin API — same convention
  // as product categories.description / .longDescription. description renders
  // above the post grid on the archive page, longDescription below it.
  description: text("description"),
  longDescription: text("long_description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBlogCategorySchema = createInsertSchema(blogCategories).omit({ id: true, createdAt: true, updatedAt: true });
export type BlogCategory = typeof blogCategories.$inferSelect;
export type InsertBlogCategory = typeof blogCategories.$inferInsert;

export const blogPosts = pgTable("blog_posts", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt"),
  content: text("content"),
  // A post's category is optional and set null (not cascade-deleted) if its
  // category is removed — losing the category shouldn't lose the post.
  categoryId: text("category_id").references(() => blogCategories.id, { onDelete: "set null" }),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  featuredImage: text("featured_image"),
  // The featured image always shows on blog/category cards regardless of this
  // flag — it only controls the large image at the top of the post itself,
  // which eats the whole above-the-fold area on mobile. Defaults to true so
  // existing posts don't change appearance until an author opts out.
  showFeaturedInPost: boolean("show_featured_in_post").default(true).notNull(),
  status: text("status").notNull().default("draft"),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

/**
 * Timestamp fields arriving from an admin form over JSON.
 *
 * drizzle-zod maps a timestamp column to z.date(), which rejects the ISO string
 * that JSON.stringify necessarily produces — so saving a blog post with a
 * publish date failed validation with a bare 400 "Invalid data". Accept a Date,
 * an ISO string, or empty/null, and normalise to Date | null.
 */
const timestampFromJson = z
  .union([z.date(), z.string(), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (value === null || value === undefined || value === "") return null;
    if (value instanceof Date) return value;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid date" });
      return z.NEVER;
    }
    return parsed;
  });

export const insertBlogPostSchema = createInsertSchema(blogPosts)
  .omit({ id: true, createdAt: true, updatedAt: true })
  .extend({ publishedAt: timestampFromJson });
export type BlogPost = typeof blogPosts.$inferSelect;
export type InsertBlogPost = typeof blogPosts.$inferInsert;

// ============================================
// CONTENT PAGES
// ============================================
export const contentPages = pgTable("content_pages", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  content: text("content"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  featuredImage: text("featured_image"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertContentPageSchema = createInsertSchema(contentPages).omit({ id: true, createdAt: true, updatedAt: true });
export type ContentPage = typeof contentPages.$inferSelect;
export type InsertContentPage = typeof contentPages.$inferInsert;

// ============================================
// LEGACY (keep for compatibility)
// ============================================
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
