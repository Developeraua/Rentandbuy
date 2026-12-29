"use client";
import { useState } from "react";
import Link from "next/link";
import { Mail, KeyRound, ArrowRight } from "lucide-react";

export default function ForgotPage() {
  const [email, setEmail] = useState(""); const [err, setErr] = useState(""); const [token, setToken] = useState(""); const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setLoading(true);
    try {
      const r = await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      setToken(d.token);
    } catch (e: any) { setErr(e.message); }
    setLoading(false);
  };
  return (
    <div className="min-h-[75vh] grid place-items-center px-4 py-14 bg-gradient-to-b from-[#BFDBFE]/70 via-[#F4F7FE] to-[#F4F7FE]">
      <div className="w-full max-w-md bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-2xl shadow-blue-900/10 p-8 animate-fadeUp">
        <div className="w-14 h-14 rounded-2xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF]"><KeyRound size={26} /></div>
        <h1 className="font-display font-black text-2xl text-[#0F172A] mt-4">Forgot password?</h1>
        <p className="text-sm text-slate-700 mt-1">Enter your account email and we'll create a secure reset link (valid 1 hour).</p>
        <form onSubmit={submit} className="grid gap-3 mt-5">
          <label className="flex items-center gap-2.5 rounded-2xl border-2 border-[#E6F0FF] focus-within:border-[#1E40AF] px-4"><Mail size={17} className="text-[#1E40AF]" /><input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" className="outline-none py-3.5 text-sm w-full" /></label>
          {err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}
          <button disabled={loading} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5 disabled:opacity-60">{loading ? "Creating reset link..." : "Send Reset Link"}</button>
        </form>
        {token && (
          <div className="mt-5 bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-emerald-800">Demo mode  - ” no SMTP configured, so your token is shown here (in production it is emailed to you):</p>
            <p className="text-[11px] font-mono break-all bg-white rounded-lg px-3 py-2 mt-2 text-slate-800">{token}</p>
            <Link href={`/reset-password?token=${token}`} className="mt-3 inline-flex items-center gap-1.5 font-bold text-[#1E40AF] text-sm hover:underline">Continue to reset password <ArrowRight size={15} /></Link>
          </div>
        )}
        <p className="text-sm text-center text-slate-700 mt-5"><Link href="/signin" className="font-bold text-[#1E40AF] hover:underline">Back to Sign In</Link></p>
      </div>
    </div>
  );
}

