"use client";
import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";
import {
  Loader2, ShieldCheck, ToggleLeft, BedDouble, Building2, ShoppingBag, CalendarCheck,
  Users, Trash2, Check, Ban, UserCheck, Activity, Sparkles, Clock, Database,
  KeyRound, Unlock,
} from "lucide-react";
import { naira } from "@/lib/helpers";

type DayPoint = { day: string; users: number; listings: number; bookings: number };

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: () => void; label: string; sub: string }) {
  return (
    <div className={`flex items-center justify-between gap-4 rounded-2xl border-2 p-4 transition ${on ? "border-[#1E40AF]/40 bg-[#E6F0FF]/60" : "border-emerald-300 bg-emerald-50"}`}>
      <div className="min-w-0">
        <p className="font-bold text-[#0F172A]">{label}</p>
        <p className={`text-xs font-bold mt-0.5 ${on ? "text-[#1E40AF]" : "text-emerald-600"}`}>{on ? "PAYMENT REQUIRED" : "FREE  - ” GATEWAY BYPASSED"}</p>
        <p className="text-xs text-slate-700 mt-1">{sub}</p>
      </div>
      <button type="button" onClick={onChange} aria-pressed={on} aria-label={`Toggle ${label} payment`}
        className={`relative shrink-0 w-16 h-9 rounded-full transition shadow-inner ${on ? "bg-[#1E40AF]" : "bg-emerald-500"}`}>
        <span className={`absolute top-1 w-7 h-7 rounded-full bg-white shadow-md transition-all ${on ? "left-8" : "left-1"}`} />
      </button>
    </div>
  );
}

function ActivityChart({ series }: { series: DayPoint[] }) {
  const W = 720, H = 250, padL = 36, padB = 36, padT = 14, padR = 10;
  const max = Math.max(1, ...series.flatMap(d => [d.users, d.listings, d.bookings]));
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const groupW = innerW / series.length;
  const barW = Math.max(4, Math.min(11, groupW / 4));
  const seriesDef = [
    { k: "users" as const, color: "#1E40AF", label: "Sign-ups" },
    { k: "listings" as const, color: "#0EA5E9", label: "Listings" },
    { k: "bookings" as const, color: "#F59E0B", label: "Bookings" },
  ];
  return (
    <div>
      <div className="flex flex-wrap gap-4 mb-3">
        {seriesDef.map(s => <span key={s.k} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700"><span className="w-3 h-3 rounded-sm" style={{ background: s.color }} /> {s.label}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="14-day site activity chart">
        {[0.25, 0.5, 0.75, 1].map(f => {
          const y = padT + innerH - innerH * f;
          return <g key={f}><line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E6F0FF" strokeWidth="1.5" />
            <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#64748B">{Math.round(max * f)}</text></g>;
        })}
        <line x1={padL} y1={padT + innerH} x2={W - padR} y2={padT + innerH} stroke="#BFDBFE" strokeWidth="2" />
        {series.map((d, i) => {
          const cx = padL + i * groupW + groupW / 2;
          return (
            <g key={i}>
              {seriesDef.map((s, j) => {
                const h = Math.max(2, (d[s.k] / max) * innerH);
                const x = cx - (barW * 1.5 + 2) + j * (barW + 2);
                return <rect key={s.k} x={x} y={padT + innerH - h} width={barW} height={h} rx={2.5} fill={s.color}><title>{`${d.day}: ${d[s.k]} ${s.label.toLowerCase()}`}</title></rect>;
              })}
              {i % 2 === 0 && <text x={cx} y={padT + innerH + 16} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#64748B">{d.day}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ControlPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState("");
  // One-time bypass key generator
  const [keys, setKeys] = useState<any[]>([]);
  const [keyListing, setKeyListing] = useState("");
  const [genKey, setGenKey] = useState("");
  const [genBusy, setGenBusy] = useState(false);
  const [genErr, setGenErr] = useState("");
  // Redeem a key
  const [redeemCode, setRedeemCode] = useState("");
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState("");
  const [redeemErr, setRedeemErr] = useState("");
  const [unlockedListingId, setUnlockedListingId] = useState<number | null>(null);

  const load = async () => {
    const r = await fetch("/api/admin/control");
    setData(await r.json());
    const k = await fetch("/api/bypass-keys").then(r => r.json()).catch(() => ({ keys: [] }));
    setKeys(k.keys || []);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line


  const generateKey = async () => {
    setGenErr(""); setGenKey(""); setGenBusy(true);
    try {
      const r = await fetch("/api/bypass-keys", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingCode: keyListing.trim() || undefined }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not generate key");
      setGenKey(d.key.code);
      setKeyListing("");
      await load();
    } catch (e: any) { setGenErr(e.message); }
    setGenBusy(false);
  };

  const redeemKey = async () => {
    setRedeemErr(""); setRedeemMsg(""); setRedeemBusy(true);
    try {
      const r = await fetch("/api/bypass-keys", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: redeemCode.trim() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Key rejected");
      setRedeemMsg(d.message || "Access granted.");
      setUnlockedListingId(d.listingId || null);
      setRedeemCode("");
      await load();
    } catch (e: any) { setRedeemErr(e.message); }
    setRedeemBusy(false);
  };

  if (!data) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>;

  if (data.error) return (
    <div className="min-h-[70vh] grid place-items-center px-4 text-center">
      <div className="max-w-md">
        <ShieldCheck className="mx-auto text-[#1E40AF]" size={54} />
        <h1 className="font-display font-black text-2xl text-[#0F172A] mt-4">Super Admin access only</h1>
        <p className="text-slate-700 mt-2">The Control Center is restricted to an active Super Admin account. Please sign in with the founder/admin login to continue.</p>
        <button onClick={() => router.push("/signin?redirect=/control")} className="mt-5 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-7 py-3 rounded-full shadow-lg shadow-blue-800/25">Sign In</button>
        <p className="text-xs text-slate-500 mt-4">Signed in as a vendor or end user? Use that account's dashboard instead.</p>
      </div>
    </div>
  );

  const { flags, bookings, uploaders, admins, series, highlights, me, listingCatalogue } = data;

  const togglePaywall = async (key: string, current: string) => {
    const next = current === "0" ? "1" : "0";
    const r = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [key]: next }) });
    if (r.ok) { setMsg(next === "0" ? "âœ“ Payment bypassed  - ” this category is now FREE for everyone." : "âœ“ Payment gateway re-enabled for this category."); await load(); }
  };
  const delBooking = async (id: number) => {
    if (!confirm("Delete this booking request? (Do this once the request has been served)")) return;
    await fetch(`/api/bookings?id=${id}`, { method: "DELETE" }); setMsg("âœ“ Booking request removed."); await load();
  };
  const patchAdmin = async (id: number, status: string, label: string) => {
    const r = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    const d = await r.json(); setMsg(r.ok ? `âœ“ Admin ${label}.` : d.error || "Action failed"); await load();
  };
  const delAdmin = async (id: number, name: string) => {
    if (!confirm(`Permanently delete admin account "${name}"?`)) return;
    const r = await fetch(`/api/admin/users?id=${id}`, { method: "DELETE" });
    const d = await r.json(); setMsg(r.ok ? "âœ“ Admin account deleted." : d.error || "Delete failed"); await load();
  };

  const statusBadge = (s: string) => s === "active" ? "bg-emerald-100 text-emerald-700" : s === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700";
  const cats: { key: string; label: string; sub: string; icon: any }[] = [
    { key: "paywall_accommodation", label: "Accommodations", sub: "Controls photos, videos & vendor phone unlock fee.", icon: BedDouble },
    { key: "paywall_hotel", label: "Hotels", sub: "Controls photos, videos & vendor phone unlock fee. Hotels never auto-delete.", icon: Building2 },
    { key: "paywall_property", label: "Properties", sub: "Controls photos, videos & vendor phone unlock fee.", icon: Building2 },
    { key: "paywall_product", label: "Products", sub: "Controls the vendor phone unlock fee.", icon: ShoppingBag },
  ];

  return (
    <div className="bg-[#F4F7FE] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[#1E40AF] font-black tracking-widest text-xs uppercase">Control Center</p>
            <h1 className="font-display font-black text-3xl text-[#0F172A] mt-1">Site Controls</h1>
            <p className="text-sm text-slate-700">Super Admin only  - ” payment bypass, one-time keys, bookings, admin verification & activity.</p>
          </div>
          <span className="inline-flex items-center gap-2 bg-[#0F172A] text-white text-sm font-bold px-4 py-2.5 rounded-full"><ShieldCheck size={16} /> {me?.name || "Super Admin"}</span>
        </div>
        {msg && <p className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-sm rounded-2xl px-4 py-3">{msg}</p>}

        {/* 1. PAYMENT GATEWAY BYPASS TOGGLES */}
        <section className="mt-7 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl bg-[#E6F0FF] text-[#1E40AF] grid place-items-center"><ToggleLeft size={22} /></span>
            <div><h2 className="font-display font-extrabold text-xl text-[#0F172A]">Payment Gateway Controls</h2><p className="text-sm text-slate-700">Turn a switch OFF to grant that category free to all visitors  - ” no payment gateway verification.</p></div>
          </div>
          <div className="grid md:grid-cols-3 gap-4 mt-5">
            {cats.map(c => (
              <div key={c.key} className="relative">
                <span className="absolute -top-2.5 left-4 z-10 bg-[#1E40AF] text-white rounded-xl p-1.5"><c.icon size={15} /></span>
                <Toggle on={flags[c.key] !== "0"} onChange={() => togglePaywall(c.key, flags[c.key])} label={c.label} sub={c.sub} />
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600 mt-4 flex items-center gap-1.5"><Sparkles size={14} className="text-[#1E40AF]" /> ON = a service fee is required to unlock (₦{Number(flags.unlock_fee || 1000)} for accommodations/properties, ₦{Number(flags.product_unlock_fee || 200)} for products). OFF = everything in that category displays free, instantly.</p>
        </section>

        {/* 1b. ONE-TIME PAYMENT BYPASS KEY (OTP) */}
        <section className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl bg-[#0F172A] text-white grid place-items-center"><KeyRound size={22} /></span>
            <div><h2 className="font-display font-extrabold text-xl text-[#0F172A]">One-Time Bypass Key (OTP)</h2><p className="text-sm text-slate-700">Generate an 11-character code that unlocks <b>one specific listing once</b>, without the service fee. The key expires immediately after that single use and can never be reused.</p></div>
          </div>

          <div className="grid md:grid-cols-2 gap-5 mt-5">
            {/* GENERATOR */}
            <div className="bg-[#E6F0FF]/70 rounded-3xl p-5 grid gap-3">
              <p className="font-display font-bold text-[#0F172A]">Generate key</p>
              <label className="text-sm font-bold text-[#0F172A]">
                Pick the listing to unlock
                <select value={keyListing} onChange={e => setKeyListing(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-3.5 py-2.5 text-sm bg-white mt-1">
                  <option value=""> - ” select a listing  - ”</option>
                  {(listingCatalogue || []).map((l: any) => (
                    <option key={l.id} value={l.listingCode || String(l.id)}>{l.listingCode || `#${l.id}`}  - ” {l.nameType}</option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-slate-700">Or paste an ID number directly (e.g. RAB-ACC-0001).</p>
              <button type="button" onClick={generateKey} disabled={genBusy}
                className="bg-cta-gradient hover:brightness-110 text-white font-black rounded-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-blue-800/25">
                {genBusy ? <><Loader2 className="animate-spin" size={18} /> Generating - ¦</> : <><KeyRound size={18} /> Generate Key</>}
              </button>
              {genErr && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">{genErr}</p>}
              {genKey && (
                <div className="bg-[#0F172A] text-white rounded-2xl p-4 text-center animate-fadeUp">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#CCE0FF]">Your one-time key</p>
                  <p className="font-display font-black text-2xl tracking-[0.15em] mt-1 break-all">{genKey}</p>
                  <p className="text-[11px] text-white/70 mt-2">Works once, for that listing only, then expires forever.</p>
                </div>
              )}
            </div>

            {/* REDEEM */}
            <div className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-5 grid gap-3">
              <p className="font-display font-bold text-[#0F172A]">Use a key to unlock a listing</p>
              <input value={redeemCode} onChange={e => setRedeemCode(e.target.value.toUpperCase())} placeholder="Enter 11-character key"
                maxLength={11}
                className="w-full rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-3.5 py-2.5 text-sm bg-white font-mono tracking-widest" />
              <button type="button" onClick={redeemKey} disabled={redeemBusy || redeemCode.trim().length < 11}
                className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-60">
                {redeemBusy ? <><Loader2 className="animate-spin" size={18} /> Verifying - ¦</> : <><Unlock size={18} /> Unlock Now</>}
              </button>
              {redeemErr && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">{redeemErr}</p>}
              {redeemMsg && <p className="text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                {redeemMsg}{unlockedListingId && <>  - ” <a href={`/listings/${unlockedListingId}`} className="underline font-bold">open the listing â†’</a></>}
              </p>}
              <p className="text-[11px] text-slate-600">Already-used keys are rejected with an "expired -  message. Ambiguous characters (Oâ†”0, I/Lâ†”1) are auto-corrected.</p>
            </div>
          </div>

          {/* Key history */}
          <div className="mt-5">
            <p className="font-display font-bold text-[#0F172A] mb-2">Generated keys ({keys.length})</p>
            {keys.length === 0 ? <p className="text-sm text-slate-700 bg-[#E6F0FF]/50 rounded-2xl p-4">No keys generated yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead><tr className="text-left text-[#1E40AF] border-b-2 border-[#E6F0FF]">{["Key", "Listing", "Status", "Created", "Used"].map(h => <th key={h} className="py-2.5 px-2 font-black text-xs">{h}</th>)}</tr></thead>
                  <tbody>
                    {keys.map((k: any) => (
                      <tr key={k.id} className="border-b border-[#E6F0FF]/70">
                        <td className="py-2.5 px-2 font-mono font-bold text-[#0F172A]">{k.code}</td>
                        <td className="py-2.5 px-2 text-slate-700">{k.listingCode || `#${k.listingId}`}</td>
                        <td className="py-2.5 px-2"><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${k.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{k.status === "active" ? "ACTIVE" : "EXPIRED"}</span></td>
                        <td className="py-2.5 px-2 text-xs text-slate-700">{new Date(k.createdAt).toLocaleString("en-NG")}</td>
                        <td className="py-2.5 px-2 text-xs text-slate-700">{k.usedAt ? new Date(k.usedAt).toLocaleString("en-NG") : " - ”"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* 5. ACTIVITY GRAPH & HIGHLIGHTS */}
        <section className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl bg-[#E6F0FF] text-[#1E40AF] grid place-items-center"><Activity size={22} /></span>
            <div><h2 className="font-display font-extrabold text-xl text-[#0F172A]">Site Activity & Highlights</h2><p className="text-sm text-slate-700">Last 14 days  - ” sign-ups, uploads and booking requests.</p></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-5">
            {[
              { l: "Total Users", v: highlights.totalUsers }, { l: "Total Listings", v: highlights.totalListings },
              { l: "New Bookings", v: highlights.newBookings }, { l: "Verified Payments", v: highlights.verifiedPayments },
              { l: "Revenue", v: naira(highlights.revenue) }, { l: "Pending Admins", v: highlights.pendingAdmins },
              { l: "Unread Messages", v: highlights.unreadMessages }, { l: "Sign-ups Today", v: highlights.todaySignups },
              { l: "Listings Today", v: highlights.todayListings }, { l: "Vendors", v: highlights.totalVendors },
            ].map(c => <div key={c.l} className="bg-[#E6F0FF]/60 rounded-2xl p-4 text-center"><p className="font-display font-black text-xl text-[#1E40AF]">{c.v}</p><p className="text-xs font-bold text-slate-700 mt-0.5">{c.l}</p></div>)}
          </div>
          <div className="mt-5 border-2 border-[#E6F0FF] rounded-2xl p-4"><ActivityChart series={series} /></div>
        </section>

        {/* 2. ALL BOOKING REQUESTS */}
        <section className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl bg-[#E6F0FF] text-[#1E40AF] grid place-items-center"><CalendarCheck size={22} /></span>
            <div><h2 className="font-display font-extrabold text-xl text-[#0F172A]">All Booking Requests</h2><p className="text-sm text-slate-700">Every paid booking request  - ” delete from the list once served.</p></div>
          </div>
          <div className="overflow-x-auto mt-5">
            {bookings.length === 0 ? <p className="text-center text-slate-700 py-8">No booking requests yet.</p> : (
              <table className="w-full text-sm min-w-[760px]">
                <thead><tr className="text-left text-[#1E40AF] border-b-2 border-[#E6F0FF]">{["Date", "Name", "Type", "Location", "Budget", "Status", ""].map(h => <th key={h} className="py-3 px-2 font-black text-xs">{h}</th>)}</tr></thead>
                <tbody>
                  {bookings.map((b: any) => (
                    <tr key={b.id} className="border-b border-[#E6F0FF]/70 hover:bg-[#E6F0FF]/40 transition">
                      <td className="py-3 px-2 text-slate-700 whitespace-nowrap">{new Date(b.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</td>
                      <td className="py-3 px-2 font-bold text-[#0F172A]">{b.name}{b.userId ? "" : <span className="ml-1.5 text-[10px] font-black bg-[#E6F0FF] text-[#1E40AF] px-1.5 py-0.5 rounded-full">GUEST</span>}</td>
                      <td className="py-3 px-2">{b.type}</td>
                      <td className="py-3 px-2 text-slate-700">{b.location || " - ”"}</td>
                      <td className="py-3 px-2 whitespace-nowrap">{Number(b.priceMax) ? `${naira(b.priceMin)}  - “ ${naira(b.priceMax)}` : " - ”"}</td>
                      <td className="py-3 px-2"><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${b.status === "new" ? "bg-[#1E40AF] text-white" : b.status === "contacted" ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`}>{b.status.toUpperCase()}</span></td>
                      <td className="py-3 px-2 text-right"><button onClick={() => delBooking(b.id)} className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* 3. UPLOADER USERS TABLE */}
        <section className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl bg-[#E6F0FF] text-[#1E40AF] grid place-items-center"><Database size={22} /></span>
            <div><h2 className="font-display font-extrabold text-xl text-[#0F172A]">Admin Users & Uploads</h2><p className="text-sm text-slate-700">Every account that can upload (vendors & admins), with uploads made and last upload time.</p></div>
          </div>
          <div className="overflow-x-auto mt-5">
            {uploaders.length === 0 ? <p className="text-center text-slate-700 py-8">No uploaders yet.</p> : (
              <table className="w-full text-sm min-w-[720px]">
                <thead><tr className="text-left text-[#1E40AF] border-b-2 border-[#E6F0FF]">{["User", "Role", "Contact", "Status", "Uploads", "Last Upload"].map(h => <th key={h} className="py-3 px-2 font-black text-xs">{h}</th>)}</tr></thead>
                <tbody>
                  {uploaders.map((u: any) => (
                    <tr key={u.id} className="border-b border-[#E6F0FF]/70 hover:bg-[#E6F0FF]/40 transition">
                      <td className="py-3 px-2 font-bold text-[#0F172A]">{u.name}</td>
                      <td className="py-3 px-2"><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${u.role === "super_admin" ? "bg-[#0F172A] text-white" : "bg-[#1E40AF] text-white"}`}>{u.role === "super_admin" ? "ADMIN" : "VENDOR"}</span></td>
                      <td className="py-3 px-2 text-slate-700 text-xs">{u.email}<br />{u.phone}</td>
                      <td className="py-3 px-2"><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${statusBadge(u.status)}`}>{u.status.toUpperCase()}</span></td>
                      <td className="py-3 px-2 font-black text-[#1E40AF] text-lg">{u.uploads}</td>
                      <td className="py-3 px-2 text-slate-700 text-xs whitespace-nowrap">{u.lastUpload ? <span className="inline-flex items-center gap-1"><Clock size={13} /> {new Date(u.lastUpload).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span> : " - ”"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* 4. ADMIN VERIFICATION */}
        <section className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl bg-[#E6F0FF] text-[#1E40AF] grid place-items-center"><UserCheck size={22} /></span>
            <div><h2 className="font-display font-extrabold text-xl text-[#0F172A]">Admin Sign-up Verification</h2><p className="text-sm text-slate-700">New Super Admin accounts start <b>pending</b>  - ” verify them, restrict an active admin, or delete an account.</p></div>
          </div>
          <div className="grid gap-3 mt-5">
            {admins.length === 0 && <p className="text-center text-slate-700 py-6">No admin accounts.</p>}
            {admins.map((a: any) => {
              const isSelf = !!me && a.id === me.id;
              const isRoot = a.email === "rentandbuysite@gmail.com";
              return (
                <div key={a.id} className="flex flex-wrap items-center gap-3 border-2 border-[#E6F0FF] rounded-2xl p-4">
                  <span className="w-11 h-11 rounded-full bg-[#0F172A] text-white grid place-items-center font-black">{a.name?.[0]}</span>
                  <div className="grow min-w-[200px]">
                    <p className="font-bold text-[#0F172A]">{a.name} {isSelf && <span className="text-xs font-bold text-[#1E40AF]">(you)</span>}</p>
                    <p className="text-xs text-slate-700">{a.email}  - ¢ {a.phone}  - ¢ joined {new Date(a.createdAt).toLocaleDateString("en-NG")}</p>
                  </div>
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${statusBadge(a.status)}`}>{a.status.toUpperCase()}</span>
                  <div className="flex flex-wrap gap-2">
                    {a.status === "pending" && <button onClick={() => patchAdmin(a.id, "active", "verified")} className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-2 rounded-full"><Check size={14} /> Verify</button>}
                    {a.status === "active" && !isSelf && !isRoot && <button onClick={() => patchAdmin(a.id, "suspended", "restricted")} className="inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-500 text-amber-950 font-bold text-xs px-3 py-2 rounded-full"><Ban size={14} /> Restrict</button>}
                    {a.status === "suspended" && !isRoot && <button onClick={() => patchAdmin(a.id, "active", "reactivated")} className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-2 rounded-full"><Check size={14} /> Reactivate</button>}
                    {!isSelf && !isRoot && <button onClick={() => delAdmin(a.id, a.name)} className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button>}
                    {(isSelf || isRoot) && <span className="text-[11px] font-bold text-slate-500 self-center">Protected</span>}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-slate-600 mt-4 flex items-center gap-1.5"><Users size={14} className="text-[#1E40AF]" /> New admin sign-ups (with the secret key) stay PENDING until verified here. Your own account and the root admin are protected from restriction/deletion.</p>
        </section>
      </div>
    </div>
  );
}

