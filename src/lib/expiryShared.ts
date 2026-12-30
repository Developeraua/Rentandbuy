// Client-safe expiry helpers (no database imports — usable in browser components).

/** How long an admin-uploaded property/accommodation stays live. */
export const EXPIRY_DAYS = 30;
export const EXPIRY_MS = EXPIRY_DAYS * 24 * 60 * 60 * 1000;

/** True if this category should auto-expire after 30 days.
 *  Hotels and products are exempt — they never auto-delete. */
export const isExpiringCategory = (category: string) =>
  category === "accommodation" || category === "property";

export const expiryDateFrom = (from: Date = new Date()) =>
  new Date(from.getTime() + EXPIRY_MS);

/** Human-readable expiry state for badges and filters. */
export function expiryState(expiresAt: string | Date | null | undefined): {
  state: "expired" | "soon" | "active" | "none";
  days: number | null;
  badge: string;
} {
  if (!expiresAt) return { state: "none", days: null, badge: "bg-slate-100 text-slate-600" };
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return { state: "expired", days: 0, badge: "bg-red-100 text-red-700" };
  const days = Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
  if (days <= 2) return { state: "soon", days, badge: "bg-amber-100 text-amber-800" };
  return { state: "active", days, badge: "bg-emerald-100 text-emerald-700" };
}
