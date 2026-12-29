import { db } from "@/db";
import { users, listings, siteSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { FALLBACK_IMAGES } from "./helpers";
import { backfillListingCodes } from "./listingId";

let seeded = false;
let codesBackfilled = false;

const DEFAULT_SETTINGS: Record<string, string> = {
  unlock_fee: "1000",        // accommodations & properties
  product_unlock_fee: "200", // products have their own (lower) service fee
  booking_fee: "2000",
  vendor_upload_fee: "1000",
  // Payment-gateway toggles per category: "1" = payment required, "0" = FREE (bypass gateway)
  paywall_accommodation: "1",
  paywall_property: "1",
  paywall_product: "1",
  founder_photo: "",
  site_email: "rentandbuysite@gmail.com",
  admin_phone: "09068865057",
  secondary_email: "dikko.devs@gmail.com",
  facebook: "https://www.facebook.com/profile.php?id=61597417172081",
  instagram: "https://www.instagram.com/rentandbuyng?dmpr=MWVyNXFyem13bjgwMw==",
  google: "https://share.google/kPJTXD0k7l9duLcxj",
  x: "https://x.com/rentandbuy",
  whatsapp: "https://wa.me/2349068865057",
  youtube: "https://youtube.com/@rentandbuy",
  tiktok: "https://tiktok.com/@rentandbuy",
};

export async function ensureSeed() {
  if (seeded) return;
  try {
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
      const ex = await db.select().from(siteSettings).where(eq(siteSettings.key, k)).limit(1);
      if (!ex[0]) await db.insert(siteSettings).values({ key: k, value: v });
    }
    const adminEx = await db.select().from(users).where(eq(users.email, "rentandbuysite@gmail.com")).limit(1);
    if (!adminEx[0]) {
      const [admin] = await db.insert(users).values({
        name: "Aliyu Usman", company: "RENTANDBUY / Dikko Devs", serviceType: "Super Admin — Founder",
        email: "rentandbuysite@gmail.com", phone: "09068865057",
        passwordHash: await bcrypt.hash(crypto.randomUUID()+crypto.randomUUID(), 10), role: "super_admin", status: "active",
      }).returning();

      const [vendor] = await db.insert(users).values({
        name: "Fatima Bello", company: "Sahel Homes & Rentals", serviceType: "Accommodation & Property Vendor",
        email: "vendor@rentandbuy.ng", phone: "08034567890",
        passwordHash: await bcrypt.hash(crypto.randomUUID()+crypto.randomUUID(), 10), role: "vendor", status: "active",
      }).returning();
      await db.insert(users).values({
        name: "Demo User", company: "", serviceType: "Home seeker in Bauchi",
        email: "demo@rentandbuy.ng", phone: "07051234567",
        passwordHash: await bcrypt.hash(crypto.randomUUID()+crypto.randomUUID(), 10), role: "end_user", status: "active",
      });

      const now = Date.now();
      const sample: any[] = [
        { vendorId: vendor.id, category: "accommodation", nameType: "2 Bedroom Furnished Flat — ATBU Road", price: 450000, location: "ATBU Road, Bauchi", waterSource: "Borehole + Bauchi Water Board", electricitySource: "PHCN + Inverter backup", description: "Bright 2-bedroom flat minutes from ATBU, tiled throughout, fitted kitchen, prepaid meter and 24/7 security. Ideal for students and visiting lecturers.", mediaUrls: [FALLBACK_IMAGES.accommodation[0], FALLBACK_IMAGES.accommodation[1], FALLBACK_IMAGES.accommodation[2]], isFeatured: true },
        { vendorId: vendor.id, category: "accommodation", nameType: "Self-Contain Studio — Federal Lowcost", price: 180000, location: "Federal Lowcost, Bauchi", waterSource: "Borehole", electricitySource: "PHCN prepaid", description: "Compact self-contain with kitchenette, bathroom and wardrobe. Quiet street, close to shops and transport.", mediaUrls: [FALLBACK_IMAGES.accommodation[3]], isFeatured: false },
        { vendorId: vendor.id, category: "accommodation", nameType: "3 Bedroom Duplex Apartment — GRA Bauchi", price: 900000, location: "GRA, Bauchi", waterSource: "Borehole + overhead tank", electricitySource: "PHCN + 5kVA inverter", description: "Spacious family duplex in GRA with boys quarters, fenced and gated, water heaters and serene neighbourhood.", mediaUrls: [FALLBACK_IMAGES.accommodation[1], FALLBACK_IMAGES.accommodation[2]], isFeatured: true },
        { vendorId: vendor.id, category: "property", nameType: "4 Bedroom Detached Duplex — New GRA", size: "650 sqm plot", price: 85000000, location: "New GRA, Bauchi", description: "Newly built detached duplex on a full plot, 4 ensuite bedrooms, study, POP ceilings, stamped concrete floor and carport for 4 cars.", mediaUrls: [FALLBACK_IMAGES.property[0], FALLBACK_IMAGES.property[1]], isFeatured: true },
        { vendorId: vendor.id, category: "property", nameType: "Commercial Land — Bauchi–Jos Road", size: "1000 sqm", price: 35000000, location: "Bauchi–Jos Road, Bauchi", description: "Dry, table land directly on the highway — perfect for plaza, hotel or filling station. C of O documents ready.", mediaUrls: [FALLBACK_IMAGES.property[2]], isFeatured: false },
        { vendorId: vendor.id, category: "property", nameType: "Luxury 5 Bedroom Villa — Inkil", size: "800 sqm plot", price: 120000000, location: "Inkil, Bauchi", description: "Elegant villa with pool, garden, gate house and maid's room. A statement home in one of Bauchi's fastest-growing districts.", mediaUrls: [FALLBACK_IMAGES.property[3], FALLBACK_IMAGES.property[0]], isFeatured: true },
        { vendorId: vendor.id, category: "product", nameType: "Hisense 55-inch 4K Smart TV", productType: "Electronics / 55\" 4K UHD", price: 385000, location: "Wunti Market, Bauchi", description: "Brand new Hisense 55\" 4K Smart TV with warranty, Netflix/YouTube built in. Free delivery within Bauchi metropolis.", mediaUrls: [FALLBACK_IMAGES.product[0], FALLBACK_IMAGES.product[2]], isFeatured: true },
        { vendorId: vendor.id, category: "product", nameType: "6-Seater Fabric Sofa Set", productType: "Furniture / 3+2+1", price: 420000, location: "Bakaro Area, Bauchi", description: "Premium locally-made 6-seater sofa set, high-density foam, stain-resistant fabric. Made to order in your colour.", mediaUrls: [FALLBACK_IMAGES.product[1], FALLBACK_IMAGES.product[3]], isFeatured: false },
        { vendorId: vendor.id, category: "product", nameType: "Solar Inverter System 3.5kVA Complete", productType: "Power / Solar + Lithium", price: 780000, location: "Yandoka Road, Bauchi", description: "Complete 3.5kVA solar system with panels, lithium battery and installation. Powers fridge, TV, fan and lights all night.", mediaUrls: [FALLBACK_IMAGES.product[2]], isFeatured: false },
        { vendorId: admin.id, category: "accommodation", nameType: "1 Bedroom Apartment — Sabon Kaura", price: 250000, location: "Sabon Kaura, Bauchi", waterSource: "Borehole", electricitySource: "PHCN", description: "Neat 1-bedroom apartment near Sabon Kaura market, newly renovated with POP and tiles.", mediaUrls: [FALLBACK_IMAGES.accommodation[2]], isFeatured: false },
        { vendorId: admin.id, category: "hotel", nameType: "Zaki Grand Suites — Hotel & Short-let", price: 45000, location: "Murtala Mohammed Way, Bauchi", waterSource: "Borehole + 24/7 water", electricitySource: "PHCN + standby generator", description: "Fully serviced hotel suites with AC, smart TV, complimentary breakfast, free Wi-Fi, 24-hour room service and secure parking. Nightly rate — book direct, no middleman.", mediaUrls: [FALLBACK_IMAGES.accommodation[1], FALLBACK_IMAGES.accommodation[3]], isFeatured: true },
        { vendorId: admin.id, category: "hotel", nameType: "Yankari View Guest House", price: 30000, location: "Gwallameji, Bauchi", waterSource: "Borehole", electricitySource: "PHCN + solar backup", description: "Clean and quiet guest house close to Yankari routes — 12 ensuite rooms, on-site restaurant, laundry service and ample parking. Nightly or weekly rates available.", mediaUrls: [FALLBACK_IMAGES.accommodation[3]], isFeatured: false },
      ];
      // stagger createdAt by inserting then we rely on id order for newest; insert reversed pace is fine
      for (const s of sample) await db.insert(listings).values(s);
      void now;
    }
    // Assign auto ID numbers to any listings that don't have one (idempotent).
    if (!codesBackfilled) { await backfillListingCodes(); codesBackfilled = true; }
    seeded = true;
  } catch (e) {
    console.error("seed error", e);
  }
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(siteSettings);
  const out: Record<string, string> = { ...DEFAULT_SETTINGS };
  rows.forEach(r => out[r.key] = r.value);
  return out;
}
