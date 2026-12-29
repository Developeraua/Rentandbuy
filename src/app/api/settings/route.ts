import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";

export const dynamic = "force-dynamic";
const ALLOWED = ["unlock_fee", "product_unlock_fee", "vendor_upload_fee", "booking_fee", "paywall_accommodation", "paywall_hotel", "paywall_property", "paywall_product", "site_email", "admin_phone", "secondary_email", "facebook", "instagram", "google", "x", "whatsapp", "youtube", "tiktok"];

// The founder photo can be a multi-MB data URL — keep it out of the general
// settings payload (served separately via /api/founder-photo) so pages stay fast.
function publicSettings(s: Record<string, string>) {
  const { founder_photo, ...rest } = s;
  return { ...rest, has_founder_photo: founder_photo ? "1" : "0" };
}

export async function GET() { await ensureSeed(); return Response.json({ settings: publicSettings(await getSettings()) }); }

export async function PATCH(req: Request) {
  // Paywall toggles and site settings: ACTIVE Super Admin only.
  const user = await getCurrentUser();
  if (!user || user.role !== "super_admin" || user.status !== "active")
    return Response.json({ error: "Active Super Admin only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  for (const k of ALLOWED) {
    if (b[k] === undefined) continue;
    const ex = await db.select().from(siteSettings).where(eq(siteSettings.key, k)).limit(1);
    if (ex[0]) await db.update(siteSettings).set({ value: String(b[k]) }).where(eq(siteSettings.key, k));
    else await db.insert(siteSettings).values({ key: k, value: String(b[k]) });
  }
  return Response.json({ settings: publicSettings(await getSettings()) });
}
