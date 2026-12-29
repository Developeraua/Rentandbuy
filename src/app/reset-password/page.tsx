"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Lock, CheckCircle2 } from "lucide-react";
import { passwordStrength } from "@/lib/helpers";

function Inner() {
  const sp = useSearchParams(); const router = useRouter();
  const [token, setToken] = useState(sp.get("token") || "");
  const [pw, setPw] = useState(""); const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState(""); const [done, setDone] = useState(false); const [loading, setLoading] = useState(false);
  const strength = passwordStrength(pw);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setLoading(true);
    try {
      const r = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: pw, confirm }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      setDone(true);
    } catch (e: any) { setErr(e.message); }
    setLoading(false);
  };
  const inp = "w-full rounded-2xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3.5 text-sm";
  return (
    <div className="min-h-[75vh] grid place-items-center px-4 py-14 bg-gradient-to-b from-[#BFDBFE]/70 via-[#F4F7FE] to-[#F4F7FE]">
      <div className="w-full max-w-md bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-2xl shadow-blue-900/10 p-8 animate-fadeUp">
        {done ? (
          <div className="text-center py-4">
            <CheckCircle2 className="mx-auto text-emerald-500" size={52} />
            <h1 className="font-display font-black text-2xl text-[#0F172A] mt-3">Password reset!</h1>
            <p className="text-sm text-slate-700 mt-1">Your new password is active. Sign in with it now.</p>
            <button onClick={() => router.push("/signin")} className="mt-5 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full px-8 py-3.5 w-full">Go to Sign In</button>
          </div>
        ) : <>
          <div className="w-14 h-14 rounded-2xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF]"><Lock size={26} /></div>
          <h1 className="font-display font-black text-2xl text-[#0F172A] mt-4">Set a new password</h1>
          <p className="text-sm text-slate-700 mt-1">Paste your reset token and choose a strong password.</p>
          <form onSubmit={submit} className="grid gap-3 mt-5">
            <input className={inp} placeholder="Reset token" value={token} onChange={e => setToken(e.target.value)} />
            <input required type="password" className={inp} placeholder="New password *" value={pw} onChange={e => setPw(e.target.value)} />
            <div className="flex items-center gap-1.5">{[1,2,3,4].map(i => <span key={i} className={`h-2 flex-1 rounded-full ${strength >= i ? "bg-[#1E40AF]" : "bg-[#E6F0FF]"}`} />)}<span className="text-[11px] font-bold text-slate-600">{["","Weak","Fair","Good","Strong"][strength]}</span></div>
            <input required type="password" className={inp} placeholder="Confirm new password *" value={confirm} onChange={e => setConfirm(e.target.value)} />
            {err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}
            <button disabled={loading} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5 disabled:opacity-60">{loading ? "Resetting..." : "Reset Password"}</button>
          </form>
          <p className="text-sm text-center mt-4"><Link href="/forgot-password" className="font-bold text-[#1E40AF] hover:underline">Request a new link</Link></p>
        </>}
      </div>
    </div>
  );
}
export default function ResetPage() { return <Suspense><Inner /></Suspense>; }
