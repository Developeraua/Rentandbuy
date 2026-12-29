import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { setAuthCookie, roleHome } from "@/lib/auth";
import { verifyOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
  const { code } = await req.json();
  if (!code || !/^\d{6}$/.test(String(code))) return NextResponse.json({ error: "Enter the 6-digit OTP" }, { status: 400 });
  const userId = await verifyOtp(String(code));
  if (!userId) return NextResponse.json({ error: "Invalid or expired OTP. Sign in again to get a new code." }, { status: 401 });
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || user.role !== "super_admin") return NextResponse.json({ error: "Invalid OTP session" }, { status: 401 });
  await setAuthCookie(user);
  return NextResponse.json({ ok: true, redirect: roleHome(user.role) });
}
