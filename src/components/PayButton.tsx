"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, CreditCard, ShieldCheck, X, Loader2, CheckCircle2 } from "lucide-react";
import { naira } from "@/lib/helpers";

/**
 * Paywall button. Flow (server-verified, never trusts client):
 * POST /api/payments/initialize -> creates pending Payment, returns reference
 * -> OPay checkout modal (demo mode if no OPAY_SECRET_KEY) -> Pay
 * -> POST /api/payments/verify (server verifies with OPay / demo) -> Unlock created
 */
export default function PayButton({ listingId, purpose, amount, label, user, onPaid, className, bookingPayload }: {
  listingId?: number; purpose: "listing_unlock" | "vendor_upload_fee" | "booking"; amount: number; label: string; user?: any;
  onPaid?: (payment?: any) => void; className?: string; bookingPayload?: any;
}) {
  const isGuestOk = purpose === "booking";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<"idle" | "init" | "paying" | "done" | "error">("idle");
  const [refCode, setRefCode] = useState("");
  const [err, setErr] = useState("");
  const [card, setCard] = useState({ number: "", expiry: "", cvv: "" });

  const start = async () => {
    if (!user && !isGuestOk) { router.push(`/signin?redirect=${listingId ? `/listings/${listingId}` : purpose === "vendor_upload_fee" ? "/dashboard/vendor" : "/"}`); return; }
    setOpen(true); setStage("init"); setErr("");
    try {
      const r = await fetch("/api/payments/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ listingId: listingId || null, purpose, amount, booking: purpose === "booking" ? bookingPayload : undefined }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not initialise payment");
      setRefCode(d.reference);
      if (d.authorizationUrl) { window.location.href = d.authorizationUrl; return; }
      setStage("idle");
    } catch (e: any) { setStage("error"); setErr(e.message); }
  };

  const pay = async () => {
    if (card.number.replace(/\s/g, "").length < 12) { setErr("Enter a test card number (e.g. 4084 0840 8408 4081) or use “Pay instantly”."); }
    setStage("paying"); setErr("");
    try {
      const r = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: refCode }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Verification failed");
      setStage("done");
      setTimeout(() => { setOpen(false); onPaid?.(d.payment); router.refresh(); }, 1200);
    } catch (e: any) { setStage("error"); setErr(e.message); }
  };

  return (
    <>
      <button onClick={start} className={className || "inline-flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-3.5 rounded-full shadow-lg shadow-blue-800/30"}>
        <Lock size={17} /> {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm grid place-items-center p-4" onClick={() => stage !== "paying" && setOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-fadeUp" onClick={e => e.stopPropagation()}>
            <div className="bg-dark-gradient text-white px-6 py-5 flex items-center justify-between">
              <div><p className="font-display font-black">OPay <span className="font-medium text-white/80 text-xs">secure checkout</span></p><p className="text-xs text-white/90">Reference: {refCode || "—"}</p></div>
              <div className="text-right"><p className="text-[11px] text-white/80">Paying</p><p className="font-black text-xl">{naira(amount)}</p></div>
            </div>
            <div className="p-6">
              {stage === "done" ? (
                <div className="text-center py-6"><CheckCircle2 className="mx-auto text-emerald-500" size={52} /><h3 className="font-display font-bold text-xl text-[#0F172A] mt-3">Payment verified!</h3><p className="text-sm text-slate-700 mt-1">Your access has been unlocked on our server. Refreshing…</p></div>
              ) : stage === "init" ? (
                <div className="text-center py-8"><Loader2 className="animate-spin mx-auto text-[#1E40AF]" size={36} /><p className="text-sm text-slate-700 mt-3">Initialising secure transaction…</p></div>
              ) : (
                <>
                  <p className="text-sm font-bold text-[#1E40AF] flex items-center gap-2 mb-1"><CreditCard size={17} className="text-[#1E40AF]" /> {purpose === "vendor_upload_fee" ? "Vendor upload service fee" : purpose === "booking" ? "Booking service fee — submit your request" : "Service fee — unlock this listing"}</p>
                  <p className="text-xs text-slate-700 mb-4">Pay once, verified server-side via OPay webhook + verify endpoint. Never trust the browser alone.</p>
                  <div className="grid gap-3">
                    <input value={card.number} onChange={e => setCard({ ...card, number: e.target.value })} placeholder="Card number 4084 0840 8408 4081 (test)" className="rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3 text-sm" />
                    <div className="grid grid-cols-2 gap-3">
                      <input value={card.expiry} onChange={e => setCard({ ...card, expiry: e.target.value })} placeholder="12/28 expiry" className="rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3 text-sm" />
                      <input value={card.cvv} onChange={e => setCard({ ...card, cvv: e.target.value })} placeholder="CVV" className="rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3 text-sm" />
                    </div>
                  </div>
                  {err && <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mt-3">{err}</p>}
                  <button onClick={pay} disabled={stage === "paying"} className="mt-4 w-full bg-cta-gradient hover:brightness-110 text-white font-black rounded-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-blue-800/25">
                    {stage === "paying" ? <><Loader2 className="animate-spin" size={18} /> Verifying with server…</> : <>Pay {naira(amount)} securely</>}
                  </button>
                  <button onClick={() => setOpen(false)} className="mt-2 w-full text-sm font-semibold text-slate-600 py-2">Cancel</button>
                  <p className="text-[11px] text-slate-600 flex items-center justify-center gap-1 mt-1"><ShieldCheck size={13} className="text-emerald-500" /> Demo mode when no OPay key is set — live mode uses liveapi.opaycheckout.com.</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

