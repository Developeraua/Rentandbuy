import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, setAuthCookie, roleHome } from "@/lib/auth";
import { startOtp } from "@/lib/otp";
import { ensureSeed } from "@/lib/seed";
import { cleanUser } from "@/lib/helpers";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await ensureSeed();
  const b = await req.json().catch(() => ({}));
  const rows = await db.select().from(users).where(eq(users.email, (b.email || "").toLowerCase())).limit(1);
  const user = rows[0];
  if (!user || !(await verifyPassword(b.password || "", user.passwordHash)))
    return Response.json({ error: "Invalid email or password." }, { status: 401 });
  if (user.status !== "active") return Response.json({ error: "This account has been suspended. Contact the Super Admin." }, { status: 403 });
  if (user.role === "super_admin") {
    try { await startOtp(user); } catch { return Response.json({ error: "Could not send OTP email. Try again." }, { status: 502 }); }
    return Response.json({ ok: true, otpRequired: true });
  }
  await setAuthCookie(user);
  const redirect = b.redirect && typeof b.redirect === "string" && b.redirect.startsWith("/") ? b.redirect : roleHome(user.role);
  return Response.json({ user: cleanUser(user), redirect });
}

