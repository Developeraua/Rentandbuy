"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, CalendarCheck, CreditCard, LockOpen, KeyRound, User } from "lucide-react";
import { naira } from "@/lib/helpers";

export default function UserDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(undefined);
  const [bookings, setBookings] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [unlocks, setUnlocks] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const me = await fetch("/api/auth/me").then(r => r.json());
      const u = me.user; setUser(u || null);
      if (!u) { router.push("/signin?redirect=/dashboard"); return; }
      if (u.role === "vendor") { router.push("/dashboard/vendor"); return; }
      if (u.role === "super_admin") { router.push("/dashboard/admin"); return; }
      setProfile(u);
      const [b, p, l] = await Promise.all([
        fetch("/api/bookings").then(r => r.json()), fetch("/api/payments").then(r => r.json()), fetch("/api/listings").then(r => r.json()),
      ]);
      setBookings(b.requests || []); setPayments(p.payments || []); setUnlocks(p.unlocks || []); setListings(l.listings || []);
    })();
  }, [router]);

  if (user === undefined) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>;
  if (!user) return null;
  const titleOf = (id: number) => listings.find((l: any) => l.id === id)?.nameType || `Listing #${id}`;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/auth/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
    const d = await r.json(); setMsg(r.ok ? "Profile saved âœ“" : d.error || "Failed"); if (r.ok) setUser(d.user);
  };
  const inp = "w-full rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-3.5 py-2.5 text-sm bg-white";

  return (
    <div className="bg-[#F4F7FE] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[#1E40AF] font-black tracking-widest text-xs">MY ACCOUNT</p>
            <h1 className="font-display font-black text-3xl text-[#0F172A] mt-1">Hello, {user.name.split(" ")[0]} ðŸ‘‹</h1>
            <p className="text-sm text-slate-700">{user.email}  - ¢ End User</p>
          </div>
          <Link href="/booking" className="inline-flex items-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-3 rounded-full shadow-lg shadow-blue-800/25"><CalendarCheck size={17} /> New Booking Request</Link>
        </div>
        {msg && <p className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-sm rounded-2xl px-4 py-3">{msg}</p>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
          {[
            { l: "My Booking Requests", v: bookings.length, icon: CalendarCheck }, { l: "Unlocked Listings", v: unlocks.length, icon: LockOpen },
            { l: "Payments Made", v: payments.filter((p: any) => p.status === "verified").length, icon: CreditCard }, { l: "Total Spent", v: naira(payments.filter((p: any) => p.status === "verified").reduce((a: number, p: any) => a + p.amount, 0)), icon: KeyRound },
          ].map((s: any) => <div key={s.l} className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-5 shadow-sm"><s.icon className="text-[#1E40AF]" size={22} /><p className="font-display font-black text-2xl text-[#1E40AF] mt-2 break-all">{s.v}</p><p className="text-sm font-semibold text-slate-700">{s.l}</p></div>)}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mt-7 items-start">
          <section className="lg:col-span-2 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-6">
            <h2 className="font-display font-bold text-xl text-[#0F172A] flex items-center gap-2"><CalendarCheck className="text-[#1E40AF]" size={20} /> My Booking Requests</h2>
            <div className="grid gap-3 mt-4">
              {bookings.length === 0 ? <p className="text-sm text-slate-700 py-6 text-center">No requests yet. <Link href="/booking" className="font-bold text-[#1E40AF] hover:underline">Submit your first booking â†’</Link></p> :
                bookings.map((b: any) => (
                  <div key={b.id} className="border-2 border-[#E6F0FF] rounded-2xl p-4">
                    <div className="flex justify-between gap-2 flex-wrap"><p className="font-bold text-[#1E40AF]">{b.type} Request <span className="text-xs text-slate-600"> - ¢ {new Date(b.createdAt).toLocaleDateString("en-NG")}</span></p>
                      <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${b.status === "new" ? "bg-[#1E40AF] text-white" : b.status === "contacted" ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`}>{b.status.toUpperCase()}</span></div>
                    <p className="text-sm text-slate-800 mt-1">{b.description || " - ”"}</p>
                    <p className="text-xs text-slate-700 mt-1">{b.location ? `ðŸ“ ${b.location}  - ¢ ` : ""}{Number(b.priceMax) ? `${naira(b.priceMin)}  - “ ${naira(b.priceMax)}` : ""}{b.notifyAt ? `  - ¢ Notify: ${new Date(b.notifyAt).toLocaleString("en-NG")}` : ""}</p>
                  </div>
                ))}
            </div>

            <h2 className="font-display font-bold text-xl text-[#0F172A] flex items-center gap-2 mt-8"><LockOpen className="text-[#1E40AF]" size={20} /> My Unlocked Listings</h2>
            <div className="grid gap-2.5 mt-4">
              {unlocks.length === 0 ? <p className="text-sm text-slate-700">Nothing unlocked yet  - ” open any listing and pay the service fee to see its photos & vendor phone.</p> :
                unlocks.map((u: any) => <Link key={u.id} href={`/listings/${u.listingId}`} className="flex items-center justify-between gap-3 bg-[#E6F0FF]/60 hover:bg-[#E6F0FF] rounded-2xl px-4 py-3 font-semibold text-[#1E40AF] text-sm"><span>{titleOf(u.listingId)}</span><span className="text-xs text-emerald-600 font-black">UNLOCKED âœ“</span></Link>)}
            </div>

            <h2 className="font-display font-bold text-xl text-[#0F172A] flex items-center gap-2 mt-8"><CreditCard className="text-[#1E40AF]" size={20} /> Payment History</h2>
            <div className="grid gap-2.5 mt-4">
              {payments.length === 0 ? <p className="text-sm text-slate-700">No payments yet.</p> : payments.map((p: any) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6F0FF] pb-2.5 text-sm">
                  <span className="font-mono text-xs text-slate-700">{p.reference}</span>
                  <span className="font-semibold capitalize">{p.purpose.replace(/_/g, " ")}{p.listingId ? `  - ¢ ${titleOf(p.listingId).slice(0, 40)}` : ""}</span>
                  <span className="font-black text-[#1E40AF]">{naira(p.amount)}</span>
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${p.status === "verified" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{p.status.toUpperCase()}</span>
                </div>
              ))}
            </div>
          </section>

          <aside className="bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-6">
            <h2 className="font-display font-bold text-xl text-[#0F172A] flex items-center gap-2"><User className="text-[#1E40AF]" size={20} /> Profile</h2>
            {profile && <form onSubmit={saveProfile} className="grid gap-3 mt-4">
              <label className="text-sm font-bold text-[#1E40AF]">Full name<input className={inp + " mt-1"} value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></label>
              <label className="text-sm font-bold text-[#1E40AF]">Phone<input className={inp + " mt-1"} value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} /></label>
              <label className="text-sm font-bold text-[#1E40AF]">Company (optional)<input className={inp + " mt-1"} value={profile.company || ""} onChange={e => setProfile({ ...profile, company: e.target.value })} /></label>
              <p className="text-xs text-slate-600">Email: <b>{profile.email}</b></p>
              <button className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3">Save Profile</button>
            </form>}
            <div className="mt-5 bg-[#E6F0FF]/70 rounded-2xl p-4 text-xs text-slate-800 leading-relaxed">Booking requests and unlocks are private to your account. Vendors & admin see requests to contact you.</div>
          </aside>
        </div>
      </div>
    </div>
  );
}

