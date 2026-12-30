"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CheckCircle2, Loader2, Clock, MapPin, Wallet, Lock } from "lucide-react";
import { naira } from "@/lib/helpers";
import PayButton from "@/components/PayButton";

export default function BookingPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(undefined);
  const [fee, setFee] = useState(500);
  const [form, setForm] = useState({ name: "", phone: "", type: "Accommodation", description: "", location: "", priceMin: "", priceMax: "", notifyAt: "" });
  const [done, setDone] = useState<any>(null);
  const [err, setErr] = useState("");
  const [needsPay, setNeedsPay] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then(r => r.json()).catch(() => ({})),
      fetch("/api/settings").then(r => r.json()).catch(() => ({})),
    ]).then(([me, se]) => {
      setUser(me.user ?? null);
      if (se.settings?.booking_fee) setFee(Number(se.settings.booking_fee) || 2000);
      if (me.user) setForm(f => ({ ...f, name: me.user.name, phone: me.user.phone || "" }));
    }).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>;

  const isValid = form.name.trim().length >= 2 && form.phone.replace(/\D/g, "").length >= 7;

  const submitWithReference = async (payment: any) => {
    setLoading(true); setErr("");
    try {
      const r = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, paymentReference: payment.reference }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not submit");
      setDone({ ...d, name: form.name, type: form.type, location: form.location });
    } catch (e: any) { setErr(e.message); }
    setLoading(false);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (Number(form.priceMin) && Number(form.priceMax) && Number(form.priceMax) < Number(form.priceMin)) return setErr("Max price must be greater than min price.");
    // Any visitor (guest or logged in) must pay the booking service fee before the request is saved.
    setNeedsPay(true);
  };

  const inp = "w-full rounded-2xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3.5 text-sm bg-white placeholder:text-slate-600";

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#E6F0FF] border-b border-blue-100">
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <CalendarCheck className="mx-auto text-[#1E40AF]" size={40} />
          <h1 className="page-title mt-3">Booking Request</h1>
          <p className="text-slate-800 mt-2 max-w-xl mx-auto">Open to <b>every site visitor</b>  - ” no sign up needed. Fill the form and complete a secure <b>{naira(fee)} service fee</b> to submit. Your request goes straight to our vendors &amp; admin, never public.</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 py-10">
        {done ? (
          <div className="bg-[#E6F0FF] border-2 border-[#1E40AF]/25 rounded-[2rem] p-10 text-center animate-fadeUp">
            <CheckCircle2 className="mx-auto text-[#1E40AF]" size={56} />
            <h2 className="font-display font-black text-2xl text-[#0F172A] mt-4">Booking request submitted!</h2>
            <p className="text-slate-800 mt-2 max-w-md mx-auto">Thank you, {done.name.split(" ")[0]}. Your <b>{done.type}</b> request{done.location ? ` in ${done.location}` : ""} is now with our vendors and the Super Admin (status: <b>New</b>).</p>
            <p className="mt-3 inline-flex items-center gap-2 bg-white border border-[#1E40AF]/30 rounded-full px-4 py-2 text-sm font-bold text-[#1E40AF]">Payment ref: {done.paidReference}</p>
            <p className="text-xs text-slate-600 mt-3">{done.guest ? "Guest booking confirmed  - ” our team will contact you at the details you provided. No account needed." : "This request is also saved to your account."}</p>
            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <button onClick={() => { setDone(null); setNeedsPay(false); setForm({ name: user?.name || "", phone: user?.phone || "", type: "Accommodation", description: "", location: "", priceMin: "", priceMax: "", notifyAt: "" }); }} className="border-2 border-[#1E40AF] text-[#1E40AF] font-bold px-6 py-3 rounded-full hover:bg-white">Submit another</button>
              {user ? (
                <button onClick={() => router.push(user.role === "vendor" ? "/dashboard/vendor" : user.role === "super_admin" ? "/dashboard/admin" : "/dashboard")} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-3 rounded-full">View My Dashboard</button>
              ) : (
                <button onClick={() => router.push("/")} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-3 rounded-full">Back to Home</button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-6 sm:p-9 grid gap-4 animate-fadeUp">
            {user && <p className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">Signed in as {user.name}  - ” your booking will be linked to your account.</p>}
            {!user && <p className="text-xs font-bold text-[#1E40AF] bg-[#E6F0FF] border border-[#1E40AF]/30 rounded-xl px-3.5 py-2.5 flex items-center gap-2"><Lock size={14} /> Booking as a guest  - ” no account needed, just complete the {naira(fee)} fee to submit.</p>}
            <div>
              <label className="text-sm font-bold text-[#1E40AF]">Your name *</label>
              <input required className={inp + " mt-1.5"} placeholder="Full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <div><label className="text-sm font-bold text-[#1E40AF]">Phone number * (admin will contact you on this)</label><input required type="tel" className={inp + " mt-1.5"} placeholder="e.g. 0803 000 0000" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div><label className="text-sm font-bold text-[#1E40AF]">Type of request *</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1.5">
                {["Accommodation", "Property", "Product", "Other"].map(t => (
                  <button type="button" key={t} onClick={() => setForm({ ...form, type: t })} className={`rounded-2xl py-3 font-bold text-sm border-2 transition ${form.type === t ? "bg-[#1E40AF] text-white border-[#1E40AF] shadow-lg shadow-blue-800/25" : "border-[#E6F0FF] text-[#1E40AF] hover:border-[#1E40AF]/50 bg-white"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-bold text-[#1E40AF]">Description</label>
              <textarea rows={4} className={inp + " mt-1.5"} placeholder={form.type === "Product" ? "e.g. I need a 55-inch smart TV, brand any, budget..." : "e.g. 2-bedroom flat near ATBU, tiled, with borehole water, for a student..."} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-bold text-[#1E40AF] flex items-center gap-1.5"><MapPin size={15} className="text-[#1E40AF]" /> Preferred location</label>
                <input className={inp + " mt-1.5"} placeholder="e.g. GRA, Bauchi / ATBU Road" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-bold text-[#1E40AF] flex items-center gap-1.5"><Clock size={15} className="text-[#1E40AF]" /> Time to be notified</label>
                <input type="datetime-local" className={inp + " mt-1.5"} value={form.notifyAt} onChange={e => setForm({ ...form, notifyAt: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="text-sm font-bold text-[#1E40AF] flex items-center gap-1.5"><Wallet size={15} className="text-[#1E40AF]" /> Price range (Ã¢ - šÂ¦)</label>
              <div className="grid grid-cols-2 gap-3 mt-1.5 items-center">
                <input type="number" min={0} className={inp} placeholder="Min price" value={form.priceMin} onChange={e => setForm({ ...form, priceMin: e.target.value })} />
                <input type="number" min={0} className={inp} placeholder="Max price" value={form.priceMax} onChange={e => setForm({ ...form, priceMax: e.target.value })} />
              </div>
              {(form.priceMin || form.priceMax) && <p className="text-xs font-semibold text-[#1E40AF] mt-1.5">Budget: {naira(Number(form.priceMin) || 0)}  - ” {naira(Number(form.priceMax) || 0)}</p>}
            </div>
            {err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}

            {!needsPay ? (
              <button type="submit" disabled={loading || !isValid} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-4 flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-blue-800/25"><CalendarCheck size={19} /> Review &amp; Pay {naira(fee)}</button>
            ) : (
              <div className="bg-[#E6F0FF]/70 border-2 border-[#1E40AF]/30 rounded-2xl p-5 text-center animate-fadeUp">
                <p className="font-display font-bold text-[#0F172A]">One secure step left  - ” service fee</p>
                <p className="text-sm text-slate-700 mt-1">Pay <b>{naira(fee)}</b> once and your booking is submitted instantly. Server-verified via Paystack.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <PayButton purpose="booking" amount={fee} label={`Pay ${naira(fee)} & Submit Booking`} user={user} bookingPayload={form} onPaid={submitWithReference} className="cta-text inline-flex items-center justify-center gap-2 bg-cta-gradient text-white font-bold px-7 py-3.5 rounded-full shadow-lg shadow-blue-800/25" />
                  <button type="button" onClick={() => setNeedsPay(false)} className="text-sm font-bold text-[#1E40AF] hover:underline px-4 py-3">Back &amp; edit</button>
                </div>
              </div>
            )}
            <p className="text-[11px] text-center text-slate-600">Visible only to Vendors &amp; Super Admin dashboards. A verified {naira(fee)} booking fee is required to submit  - ” it keeps requests genuine.</p>
          </form>
        )}
      </div>
    </div>
  );
}



