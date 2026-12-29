import { db } from "@/db";
import { users, listings, bookingRequests, payments, messages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";
import { cleanUser } from "@/lib/helpers";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  // Control Center is restricted to ACTIVE Super Admins only.
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "super_admin" || admin.status !== "active")
    return Response.json({ error: "Active Super Admin only" }, { status: 403 });

  const [allUsers, allListings, allBookings, allPayments, allMessages, settings] = await Promise.all([
    db.select().from(users).orderBy(desc(users.id)),
    db.select().from(listings).orderBy(desc(listings.id)),
    db.select().from(bookingRequests).orderBy(desc(bookingRequests.id)),
    db.select().from(payments).orderBy(desc(payments.id)),
    db.select().from(messages).orderBy(desc(messages.id)),
    getSettings(),
  ]);

  // Uploaders (vendors + admins) with upload counts and last upload time
  const uploaders = allUsers
    .filter(u => u.role === "vendor" || u.role === "super_admin")
    .map(u => {
      const ups = allListings.filter(l => l.vendorId === u.id).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      return { ...cleanUser(u), uploads: ups.length, lastUpload: ups[0]?.createdAt ?? null };
    });

  // Admin accounts awaiting verification / currently active / suspended
  const admins = allUsers.filter(u => u.role === "super_admin").map(cleanUser);

  // 14-day activity series
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i)); return d; });
  const sameDay = (x: any, d: Date) => { const t = new Date(x.createdAt); return t.getFullYear() === d.getFullYear() && t.getMonth() === d.getMonth() && t.getDate() === d.getDate(); };
  const series = days.map(d => ({
    day: d.toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
    users: allUsers.filter(u => sameDay(u, d)).length,
    listings: allListings.filter(l => sameDay(l, d)).length,
    bookings: allBookings.filter(b => sameDay(b, d)).length,
  }));

  const verified = allPayments.filter(p => p.status === "verified");
  const highlights = {
    totalUsers: allUsers.length,
    totalVendors: allUsers.filter(u => u.role === "vendor").length,
    totalListings: allListings.length,
    newBookings: allBookings.filter(b => b.status === "new").length,
    pendingAdmins: admins.filter(a => a.status === "pending").length,
    verifiedPayments: verified.length,
    revenue: verified.reduce((a, p) => a + p.amount, 0),
    unreadMessages: allMessages.filter(m => !m.isRead).length,
    todaySignups: allUsers.filter(u => sameDay(u, new Date())).length,
    todayListings: allListings.filter(l => sameDay(l, new Date())).length,
  };

  // Listing catalogue (for the one-time bypass key generator)
  // Expired listings cannot be unlocked, so exclude them from the key generator.
  const now = new Date();
  const listingCatalogue = allListings
    .filter(l => !l.expiresAt || new Date(l.expiresAt) > now)
    .map(l => ({ id: l.id, listingCode: l.listingCode, nameType: l.nameType, category: l.category, expiresAt: l.expiresAt }));

  return Response.json({
    listingCatalogue,
    flags: {
      paywall_accommodation: settings.paywall_accommodation,
      paywall_hotel: settings.paywall_hotel,
      paywall_property: settings.paywall_property,
      paywall_product: settings.paywall_product,
      unlock_fee: settings.unlock_fee,
      product_unlock_fee: settings.product_unlock_fee,
    },
    bookings: allBookings,
    uploaders,
    admins,
    series,
    highlights,
    me: cleanUser(admin),
  });
}
