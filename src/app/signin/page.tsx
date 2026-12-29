"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, LogIn, ShieldCheck, Store, User } from "lucide-react";


function Inner() {
  const router = useRouter(); const sp = useSearchParams();
  const redirect = sp.get("redirect") || "";
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false); const [otpStep, setOtpStep] = useState(false); const [code, setCode] = useState("");
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setLoading(true);
    try {
      const r = await fetch("/api/auth/signin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, redirect }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Sign in failed"); if (d.otpRequired) { setOtpStep(true); setLoading(false); return; }
      router.push(d.redirect || "/"); router.refresh();
    } catch (e: any) { setErr(e.message); setLoading(false); }
  };
  const submitOtp = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); setLoading(true);
  try { const r = await fetch("/api/auth/verify-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
  const d = await r.json(); if (!r.ok) throw new Error(d.error || "OTP failed");
  router.push(d.redirect || "/"); router.refresh();
  } catch (e: any) { setErr(e.message); setLoading(false); } };
const fill = (email: string, password: string) => setForm({ email, password });

  return (
    <div className="min-h-[80vh] grid place-items-center px-4 py-14 bg-gradient-to-b from-[#BFDBFE]/70 via-[#F4F7FE] to-[#F4F7FE]">
      <div className="w-full max-w-md bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-2xl shadow-blue-900/10 p-7 sm:p-9 animate-fadeUp">
        <div className="text-center">
          <img loading="lazy" decoding="async" src="https://ibeihkdyznjsoshjggav.supabase.co/storage/v1/object/public/site_pictures/admin/logo.jpeg" alt="RentandBuy logo" className="h-16 w-auto mx-auto object-contain" />
          <h1 className="font-display font-black text-2xl text-[#0F172A] mt-4">Welcome back</h1>
          <p className="text-sm text-slate-700 mt-1">Sign in to book, unlock listings & manage uploads.</p>
        </div>
        {otpStep ? (<form onSubmit={submitOtp} className="grid gap-3 mt-6">
<p className="text-sm font-bold text-[#0F172A] bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">Super Admin security: we emailed a 6-digit OTP to {form.email}. It expires in 10 minutes.</p>
<input required inputMode="numeric" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} placeholder="Enter 6-digit OTP" className="rounded-2xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3.5 text-center text-xl font-black tracking-[0.4em]" />
{err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}
<button disabled={loading || code.length !== 6} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-4 disabled:opacity-60">{loading ? "Verifying..." : "Verify OTP & Sign In"}</button>
<button type="button" onClick={() => { setOtpStep(false); setCode(""); setErr(""); }} className="text-sm font-bold text-slate-600">Back / resend OTP</button>
</form>) : (<form onSubmit={submit} className="grid gap-3 mt-6">
          <label className="flex items-center gap-2.5 rounded-2xl border-2 border-[#E6F0FF] focus-within:border-[#1E40AF] px-4"><Mail size={17} className="text-[#1E40AF] shrink-0" /><input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="outline-none py-3.5 text-sm w-full" /></label>
          <label className="flex items-center gap-2.5 rounded-2xl border-2 border-[#E6F0FF] focus-within:border-[#1E40AF] px-4"><Lock size={17} className="text-[#1E40AF] shrink-0" /><input required type={show ? "text" : "password"} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Password" className="outline-none py-3.5 text-sm w-full" /><button type="button" onClick={() => setShow(!show)} className="text-slate-600 hover:text-[#1E40AF]">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></label>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600 text-xs">Bauchi • Secure session cookie</span>
            <Link href="/forgot-password" className="font-bold text-[#1E40AF] hover:underline">Forgot password?</Link>
          </div>
          {err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}
          <button disabled={loading} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-4 flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-blue-800/25"><LogIn size={18} /> {loading ? "Signing in..." : "Sign In"}</button>
        </form>)}
        <p className="text-sm text-center text-slate-700 mt-5">New here? <Link href="/signup" className="font-bold text-[#1E40AF] hover:underline">Create an account</Link></p>

      </div>
    </div>
  );
}
export default function SignInPage() { return <Suspense><Inner /></Suspense>; }


