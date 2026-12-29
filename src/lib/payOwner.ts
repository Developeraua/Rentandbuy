import { cookies } from "next/headers";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";

export const GUEST_COOKIE = "rab_guest";
export type Purpose = "listing_unlock" | "vendor_upload_fee" | "booking";

/**
 * Resolve who is paying. Logged-in users pay as themselves.
 * Guests (for booking payments) get a stable anonymous cookie id so the server
 * can tie a guest payment reference to that browser — no client-side trust.
 */
export async function paymentOwner(setCookie = false) {
  const user = await getCurrentUser();
  if (user) return { user, guestKey: null as string | null, setCookie: false };
  const c = await cookies();
  let key = c.get(GUEST_COOKIE)?.value;
  if (!key) {
    key = crypto.randomBytes(20).toString("hex");
    // A guest booking payment must be verifiable by the same browser, so persist the id.
    c.set(GUEST_COOKIE, key, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return { user: null, guestKey: key, setCookie };
}

export const isValidPurpose = (p: any): p is Purpose =>
  p === "listing_unlock" || p === "vendor_upload_fee" || p === "booking";
