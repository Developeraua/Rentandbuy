import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const SECRET = new TextEncoder().encode((process.env.AUTH_SECRET as string));
export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

export async function signToken(user: { id: number; email: string; role: string }) {
  return new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" }).setSubject(String(user.id))
    .setExpirationTime("7d").sign(SECRET);
}
export async function setAuthCookie(user: any) {
  const token = await signToken(user);
  const c = await cookies();
  c.set("rab_token", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" && !!process.env.NEXT_PUBLIC_SITE_URL });
}
export async function clearAuthCookie() {
  const c = await cookies(); c.delete("rab_token");
}
export async function getCurrentUser() {
  try {
    const c = await cookies(); const token = c.get("rab_token")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, SECRET);
    const id = Number(payload.sub);
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!rows[0] || rows[0].status !== "active") return null;
    return rows[0];
  } catch { return null; }
}
export const roleHome = (role: string) =>
  role === "super_admin" ? "/dashboard/admin" : role === "vendor" ? "/dashboard/vendor" : "/";
