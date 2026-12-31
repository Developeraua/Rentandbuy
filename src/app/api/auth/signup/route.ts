import { db } from "@/db";
import { notifyAdmins } from "@/lib/notify";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, setAuthCookie, roleHome } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { isValidEmail, isValidNigerianPhone, normalizePhone, passwordStrength, cleanUser } from "@/lib/helpers";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await ensureSeed();
  const b = await req.json().catch(() => ({}));
  const role = ["end_user", "vendor", "super_admin"].includes(b.role) ? b.role : "end_user";
  if (!b.name?.trim()) return Response.json({ error: "Full name is required." }, { status: 400 });
  if (!isValidEmail(b.email || "")) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  if (!isValidNigerianPhone(b.phone || "")) return Response.json({ error: "Please enter a valid Nigerian phone number (e.g. 09068865057)." }, { status: 400 });
  if (!b.password || b.password !== b.confirm) return Response.json({ error: "Passwords do not match." }, { status: 400 });
  if (passwordStrength(b.password) < 3) return Response.json({ error: "Password is too weak — use 8+ characters with uppercase, a number and a symbol." }, { status: 400 });
  if (role === "super_admin") {
    const expected = process.env.ADMIN_SECRET_KEY;
    if (!expected || b.secretKey !== expected) return Response.json({ error: "Invalid Super Admin secret / invite key." }, { status: 403 });
  }
  const ex = await db.select().from(users).where(eq(users.email, b.email.toLowerCase())).limit(1);
  if (ex[0]) return Response.json({ error: "An account with this email already exists. Please sign in." }, { status: 409 });
  const [user] = await db.insert(users).values({
    name: b.name.trim(), company: (b.company || "").trim(), serviceType: (b.serviceType || "").trim(),
    email: b.email.toLowerCase(), phone: normalizePhone(b.phone), passwordHash: await hashPassword(b.password),
    role,
    // New Super Admin signups start PENDING — an existing active Super Admin must verify
    // them from the Control Center before they get admin powers.
    status: role === "super_admin" ? "pending" : "active",
  }).returning();
  await setAuthCookie(user);
  return Response.json({ user: cleanUser(user), redirect: roleHome(role) }, { status: 201 });
}
