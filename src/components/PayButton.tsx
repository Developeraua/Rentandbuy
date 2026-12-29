"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Loader2, ShieldCheck } from "lucide-react";
import { naira } from "@/lib/helpers";
export default function PayButton({ listingId, purpose, amount, label, user, onPaid, className, bookingPayload }: {
  listingId?: number; purpose: "listing_unlock" | "vendor_upload_fee" | "booking"; amount: number; label: string; user?: any;
  onPaid?: (payment?: any) => void; className?: string; bookingPayload?: any;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function start() {
    if (!user && purpose === "vendor_upload_fee") { router.push("/login"); return; }
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/payments/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ listingId, purpose, booking: bookingPayload }) });
      const d = await r.json();
      if (!r.ok || !d.authorizationUrl) throw new Error(d.error || "Could not start payment");
      window.location.href = d.authorizationUrl;
    } catch (e: any) { setErr(e.message || "Payment failed"); setBusy(false); }
  }
  return (
    <div>
      <button type="button" onClick={start} disabled={busy} className={className || "flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"}>
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
        {busy ? "Redirecting to Paystack..." : (label.includes("\u20A6") ? label : label + " - " + naira(amount))}
      </button>
      <p className="mt-2 flex items-center justify-center gap-1 text-center text-xs text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-green-600" /> Secured by Paystack</p>
      {err && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
    </div>
  );
}
