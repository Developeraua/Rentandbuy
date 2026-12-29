import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import crypto from "crypto";
import nodemailer from "nodemailer";

const SECRET = new TextEncoder().encode(process.env.AUTH_SECRET || "rentandbuy-secret-change-in-production-2026");
const hash = (code: string) => crypto.createHash("sha256").update(code + (process.env.AUTH_SECRET || "rab")).digest("hex");
const attempts = new Map<string, number>();

export async function startOtp(user: { id: number; email: string }) {
  const code = String(crypto.randomInt(100000, 1000000));
  const token = await new SignJWT({ purpose: "otp", otpHash: hash(code), email: user.email })
    .setProtectedHeader({ alg: "HS256" }).setSubject(String(user.id))
    .setExpirationTime("10m").sign(SECRET);
  const c = await cookies();
  c.set("rab_otp", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600, secure: process.env.NODE_ENV === "production" });
  attempts.delete(String(user.id));
  const t = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await t.sendMail({
    from: process.env.SMTP_USER, to: user.email,
    subject: "Your RentAndBuy Super Admin OTP: " + code,
    text: "Your 6-digit Super Admin login OTP is " + code + ". It expires in 10 minutes. If you did not try to sign in, change your password immediately.",
  });
}

export async function verifyOtp(code: string): Promise<number | null> {
  const c = await cookies();
  const token = c.get("rab_otp")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.purpose !== "otp" || !payload.sub) return null;
    const tries = (attempts.get(payload.sub) || 0) + 1;
    attempts.set(payload.sub, tries);
    if (tries > 5) { c.delete("rab_otp"); return null; }
    const ok = crypto.timingSafeEqual(Buffer.from(hash(code)), Buffer.from(String(payload.otpHash)));
    if (!ok) return null;
    attempts.delete(payload.sub);
    c.delete("rab_otp");
    return Number(payload.sub);
  } catch { return null; }
}
