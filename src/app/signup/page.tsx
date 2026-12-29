"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, UserPlus, ShieldCheck, Store, User, KeyRound, Check, X } from "lucide-react";
import { isValidEmail, isValidNigerianPhone, passwordStrength } from "@/lib/helpers";

const TABS = [
  { k: "end_user", l: "End User", icon: User, note: "For tenants & buyers — book, pay & unlock listings." },
  { k: "vendor", l: "Vendor", icon: Store, note: "List your accommodations, properties & products (upload fee applies)." },
  { k: "super_admin", l: "Super Admin", icon: ShieldCheck, note: "Invite-only. Requires the admin secret key." },
];

export default function SignUpPage() {
  const router = useRouter();
  const [role, setRole] = useState("end_user");
  const [form, setForm] = useState({ name: "", company: "", serviceType: "", email: "", phone: "", password: "", confirm: "", secretKey: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);

  const strength = passwordStrength(form.password);
  const match = form.confirm.length > 0 && form.password === form.confirm;
  const mismatch = form.confirm.length > 0 && form.password !== form.confirm;
  const phoneOk = form.phone.length > 3 && isValidNigerianPhone(form.phone);
  const emailOk = form.email.length > 3 && isValidEmail(form.email);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!isValidEmail(form.email)) return setErr("Please enter a valid email address.");
    if (!isValidNigerianPhone(form.phone)) return setErr("Please enter a valid Nigerian phone number (e.g. 09068865057).");
    if (mismatch) return setErr("Passwords do not match.");
    if (strength < 3) return setErr("Password too weak — use 8+ characters with uppercase, a number and a symbol.");
    if (role === "super_admin" && !form.secretKey.trim()) return setErr("Super Admin secret / invite key is required.");
    setLoading(true);
    try {
      const r = await fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, role }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Sign up failed");
      router.push(d.redirect || "/"); router.refresh();
    } catch (e: any) { setErr(e.message); setLoading(false); }
  };

  const inp = "w-full rounded-2xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3.5 text-sm bg-white placeholder:text-slate-600";
  const active = TABS.find(t => t.k === role)!;

  return (
    <div className="min-h-[80vh] px-4 py-12 bg-gradient-to-b from-[#BFDBFE]/70 via-[#F4F7FE] to-[#F4F7FE]">
      <div className="w-full max-w-xl mx-auto bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-2xl shadow-blue-900/10 p-6 sm:p-9 animate-fadeUp">
        <div className="text-center">
          <h1 className="font-display font-black text-3xl text-[#0F172A]">Create your account</h1>
          <p className="text-sm text-slate-700 mt-1">Choose your account type — every role gets its own dashboard.</p>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-6 bg-[#E6F0FF] p-1.5 rounded-full">
          {TABS.map(t => (
            <button key={t.k} type="button" onClick={() => setRole(t.k)} className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs sm:text-sm font-bold transition ${role === t.k ? "bg-[#1E40AF] text-white shadow" : "text-[#1E40AF] hover:bg-white/70"}`}><t.icon size={15} /> <span className="hidden sm:inline">{t.l}</span><span className="sm:hidden">{t.l.replace(" User", "").replace("Super ", "")}</span></button>
          ))}
        </div>
        <p className="text-xs font-semibold text-[#1E40AF] bg-[#E6F0FF]/70 rounded-xl px-3.5 py-2.5 mt-3 text-center">{active.note}</p>

        <form onSubmit={submit} className="grid gap-3 mt-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required className={inp} placeholder="Full name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <input className={inp} placeholder={role === "end_user" ? "Company (optional)" : "Company *"} required={role !== "end_user"} value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
          </div>
          <input className={inp} placeholder={role === "vendor" ? "Service / Vendor type (e.g. Accommodation Vendor)" : role === "super_admin" ? "Service type (e.g. Founder / Super Admin)" : "Service / what do you need? (optional)"} value={form.serviceType} onChange={e => setForm({ ...form, serviceType: e.target.value })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="relative">
              <input required type="email" className={inp} placeholder="Email address *" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              {form.email && (emailOk ? <Check className="absolute right-3.5 top-4 text-emerald-500" size={17} /> : <X className="absolute right-3.5 top-4 text-red-400" size={17} />)}
            </div>
            <div className="relative">
              <input required className={inp} placeholder="Phone (Nigerian) *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              {form.phone.length > 3 && (phoneOk ? <Check className="absolute right-3.5 top-4 text-emerald-500" size={17} /> : <X className="absolute right-3.5 top-4 text-red-400" size={17} />)}
            </div>
          </div>
          {form.phone.length > 3 && !phoneOk && <p className="text-xs font-semibold text-red-500 -mt-1">Enter a valid Nigerian number, e.g. 09068865057 or +234806...</p>}
          <div className="relative">
            <input required type={show ? "text" : "password"} className={inp} placeholder="Password *" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3.5 top-4 text-slate-600 hover:text-[#1E40AF]">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map(i => <span key={i} className={`h-2 flex-1 rounded-full ${strength >= i ? (strength <= 2 ? "bg-red-400" : strength === 3 ? "bg-amber-400" : "bg-emerald-500") : "bg-[#E6F0FF]"}`} />)}
            <span className="text-[11px] font-bold text-slate-600 ml-1">{["", "Weak", "Fair", "Good", "Strong"][strength]}</span>
          </div>
          <div className="relative">
            <input required type={show ? "text" : "password"} className={inp + (mismatch ? " !border-red-300" : match ? " !border-emerald-400" : "")} placeholder="Confirm password *" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} />
            {form.confirm && (match ? <Check className="absolute right-3.5 top-4 text-emerald-500" size={18} /> : <X className="absolute right-3.5 top-4 text-red-400" size={18} />)}
          </div>
          {mismatch && <p className="text-xs font-semibold text-red-500 -mt-1">Passwords do not match yet.</p>}
          {match && <p className="text-xs font-semibold text-emerald-600 -mt-1">Passwords match ✓</p>}

          {role === "super_admin" && (
            <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 grid gap-2">
              <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5"><KeyRound size={15} /> Super Admin creation is gated by invite secret key.</p>
              <input className={inp + " !border-amber-200"} placeholder="Secret / invite key *" value={form.secretKey} onChange={e => setForm({ ...form, secretKey: e.target.value })} />
              <p className="text-[11px] text-amber-700">Demo key: <b>RAB-ADMIN-2026</b> (set via ADMIN_SECRET_KEY in production). The seeded Super Admin is Aliyu Usman — rentandbuysite@gmail.com.</p>
            </div>
          )}

          {err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}
          <button disabled={loading} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-4 flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-blue-800/25"><UserPlus size={18} /> {loading ? "Creating account..." : `Sign Up as ${active.l}`}</button>
        </form>
        <p className="text-sm text-center text-slate-700 mt-5">Already have an account? <Link href="/signin" className="font-bold text-[#1E40AF] hover:underline">Sign In</Link></p>
      </div>
    </div>
  );
}
