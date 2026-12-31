import { pgTable, serial, text, integer, timestamp,
  boolean, uniqueIndex, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company").default(""),
  serviceType: text("service_type").default(""),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("end_user"), // end_user | vendor | super_admin
  status: text("status").notNull().default("active"), // active | pending | suspended
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const listings = pgTable("listings", {
  id: serial("id").primaryKey(),
  listingCode: text("listing_code").unique(), // auto-generated ID e.g. RAB-ACC-0001
  vendorId: integer("vendor_id").references(() => users.id).notNull(),
  category: text("category").notNull(), // accommodation | property | product
  nameType: text("name_type").notNull(),
  productType: text("product_type").default(""),
  price: integer("price").notNull(),
  location: text("location").notNull(),
  waterSource: text("water_source").default(""),
  electricitySource: text("electricity_source").default(""),
  size: text("size").default(""),
  description: text("description").default(""),
  mediaUrls: jsonb("media_urls").$type<string[]>().default([]),
  isFeatured: boolean("is_featured").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // Auto-expiry: admin-uploaded properties/accommodations live for 30 days.
  // NULL = never expires (vendor uploads, products).
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  listingId: integer("listing_id"),
  purpose: text("purpose").notNull(), // listing_unlock | vendor_upload_fee | booking
  amount: integer("amount").notNull(),
  gateway: text("gateway").default("Paystack"),
  reference: text("reference").notNull().unique(),
  status: text("status").notNull().default("pending"), // pending | verified | failed
  consumed: boolean("consumed").default(false),
    bookingPayload: jsonb("booking_payload").$type<any | null>(), // guest booking details, consumed on submit
  guestKey: text("guest_key"), // anonymous payer id for guest booking payments
  guestName: text("guest_name"), // guest contact name for booking payments
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const unlocks = pgTable("unlocks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id), // null for guest/bypass-key unlocks
  listingId: integer("listing_id").notNull(),
  paymentId: integer("payment_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [uniqueIndex("unlock_user_listing_idx").on(t.userId, t.listingId)]);

export const bookingRequests = pgTable("booking_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  type: text("type").notNull(),
  description: text("description").default(""),
  location: text("location").default(""),
  priceMin: integer("price_min").default(0),
  priceMax: integer("price_max").default(0),
  notifyAt: text("notify_at").default(""),
  status: text("status").notNull().default("new"), // new | contacted | closed
  isRead: boolean("is_read").default(false),
  served: boolean("served").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tel: text("tel").default(""),
  email: text("email").default(""),
  subject: text("subject").default(""),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull().default(""),
});

export const partners = pgTable("partners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note").default(""),
  imageUrl: text("image_url").notNull(), // URL or data URL uploaded by Super Admin
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// One-time payment-bypass keys, generated from the Control Center.
// Each key unlocks ONE specific listing once, then expires forever.
export const bypassKeys = pgTable("bypass_keys", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // 11-char random mixed-character code
  listingId: integer("listing_id").notNull(), // the single listing this key unlocks
  listingCode: text("listing_code"), // snapshot e.g. RAB-ACC-0001 (for display)
  purpose: text("purpose").notNull().default("listing_unlock"),
  status: text("status").notNull().default("active"), // active | used
  createdBy: text("created_by"), // name/email of whoever generated it (may be null = public)
  usedByUserId: integer("used_by_user_id"),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
});



export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  link: text("link").notNull().default(""),
  dedupe: text("dedupe"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
