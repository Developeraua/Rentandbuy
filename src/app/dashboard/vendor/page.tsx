"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Building2, CalendarCheck, CreditCard, User, Upload, Pencil, Trash2, X, Check, MailOpen, Phone } from "lucide-react";
import { naira } from "@/lib/helpers";
import { expiryState } from "@/lib/expiryShared";
import PayButton from "@/components/PayButton";

type Tab = "listings" | "bookings" | "payments" | "profile";

export default function VendorDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(undefined);
  const [tab, setTab] = useState<Tab>("listings");
  const [listings, setListings] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [me, li, bo, pa, se] = await Promise.all([
      fetch("/api/auth/me").then(r => r.json()),
      fetch("/api/listings").then(r => r.json()),
      fetch("/api/bookings").then(r => r.json()),
      fetch("/api/payments").then(r => r.json()),
      fetch("/api/settings").then(r => r.json()),
    ]);
    const u = me.user;
    setUser(u || null);
    if (!u) { router.push("/signin?redirect=/dashboard/vendor"); return; }
    if (u.role === "end_user") { router.push("/dashboard"); return; }
    if (u.role === "super_admin") { router.push("/dashboard/admin"); return; }
    setProfile(u);
    setListings((li.listings || []).filter((x: any) => x.vendorId === u.id));
    setBookings(bo.requests || []); setPayments(pa.payments || []); setSettings(se.settings || {});
    setLoading(false);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  if (user === undefined || loading) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>;
  if (!user) return null;

  const uploadCredit = payments.some((p: any) => p.purpose === "vendor_upload_fee" && p.status === "verified" && !p.consumed);
  const newReq = bookings.filter((b: any) => b.status === "new").length;

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch(`/api/listings/${edit.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...edit, price: Number(edit.price) }) });
    if (r.ok) { setEdit(null); setMsg("Listing updated âœ“"); load(); } else setMsg("Update failed");
  };
  const delListing = async (id: number) => { if (!confirm("Delete this listing permanently?")) return; await fetch(`/api/listings/${id}`, { method: "DELETE" }); load(); };
  const setBooking = async (id: number, patch: any) => { await fetch("/api/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...patch }) }); load(); };
  const delBooking = async (id: number) => { if (!confirm("Delete this booking request?")) return; await fetch(`/api/bookings?id=${id}`, { method: "DELETE" }); load(); };
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/auth/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
    const d = await r.json(); if (r.ok) { setUser(d.user); setMsg("Profile saved âœ“  - ” this phone now shows under your listings after unlock."); } else setMsg(d.error || "Failed");
  };

  const inp = "w-full rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-3.5 py-2.5 text-sm bg-white";
  const tabs: { k: Tab; l: string; icon: any; badge?: number }[] = [
    { k: "listings", l: "My Listings", icon: Building2 }, { k: "bookings", l: "Booking Requests", icon: CalendarCheck, badge: newReq },
    { k: "payments", l: "Payment History", icon: CreditCard }, { k: "profile", l: "Profile Settings", icon: User },
  ];

  return (
    <div className="bg-[#F4F7FE] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[#1E40AF] font-black tracking-widest text-xs">VENDOR DASHBOARD</p>
            <h1 className="font-display font-black text-3xl text-[#0F172A] mt-1">Hello, {user.name.split(" ")[0]} ðŸ‘‹</h1>
            <p className="text-sm text-slate-700">{user.company || "Vendor"}  - ¢ {user.phone}  - ¢ {uploadCredit ? <span className="font-bold text-emerald-600">Upload fee credit available âœ“</span> : <span className="font-bold text-amber-600">No upload fee credit  - ” pay {naira(Number(settings.vendor_upload_fee || 1000))} before your next upload</span>}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!uploadCredit && <PayButton purpose="vendor_upload_fee" amount={Number(settings.vendor_upload_fee || 1000)} label={`Pay ${naira(Number(settings.vendor_upload_fee || 1000))} Upload Fee`} user={user} onPaid={load} className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-500 text-amber-950 font-black px-5 py-3 rounded-full text-sm shadow-lg" />}
            <Link href="/accommodations" className="inline-flex items-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-5 py-3 rounded-full text-sm shadow-lg shadow-blue-800/25"><Upload size={16} /> Upload New Listing</Link>
          </div>
        </div>
        {msg && <p className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-sm rounded-2xl px-4 py-3">{msg}</p>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
          {[
            { l: "My Listings", v: listings.length, href: "/accommodations" }, { l: "New Booking Requests", v: newReq },
            { l: "Total Requests", v: bookings.length }, { l: "Verified Payments", v: payments.filter((p: any) => p.status === "verified").length },
          ].map((s: any) => <div key={s.l} className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-5 shadow-sm"><p className="font-display font-black text-3xl text-[#1E40AF]">{s.v}</p><p className="text-sm font-semibold text-slate-700 mt-1">{s.l}</p></div>)}
        </div>

        <div className="flex flex-wrap gap-2 mt-7">
          {tabs.map(t => <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-2 px-5 py-3 rounded-full font-bold text-sm transition ${tab === t.k ? "bg-[#1E40AF] text-white shadow-lg shadow-blue-800/25" : "bg-white border-2 border-[#E6F0FF] text-[#1E40AF] hover:border-[#1E40AF]/50"}`}><t.icon size={16} /> {t.l} {t.badge ? <span className="bg-red-500 text-white text-[11px] font-black rounded-full px-2 py-0.5">{t.badge} new</span> : null}</button>)}
        </div>

        <div className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          {tab === "listings" && (
            <div>
              <div className="flex flex-wrap gap-2 mb-5">
                {[["Accommodation", "/accommodations"], ["Hotel", "/hotels"], ["Property", "/properties"], ["Product", "/products"]].map(([l, h]) => <Link key={h} href={h} className="inline-flex items-center gap-1.5 bg-[#E6F0FF] hover:bg-[#1E40AF] hover:text-white text-[#1E40AF] font-bold text-sm px-4 py-2.5 rounded-full transition"><Upload size={15} /> Upload {l}</Link>)}
              </div>
              {listings.length === 0 ? <p className="text-center text-slate-700 py-10">No listings yet. Click Upload above  - ” vendors pay a verified upload fee of {naira(Number(settings.vendor_upload_fee || 1000))} per listing (all categories).</p> : (
                <div className="grid gap-3">
                  {listings.map((l: any) => (
                    <div key={l.id} className="flex flex-wrap items-center gap-3 border-2 border-[#E6F0FF] rounded-2xl p-3.5 hover:border-[#1E40AF]/40 transition">
                      <img loading="lazy" decoding="async" src={l.mediaUrls?.[0]} alt="" className="w-16 h-16 rounded-xl object-cover bg-[#E6F0FF]" />
                      <div className="grow min-w-[180px]"><Link href={`/listings/${l.id}`} className="font-bold text-[#1E40AF] hover:underline">{l.nameType}</Link><p className="text-xs text-slate-700 capitalize">{l.listingCode && <span className="font-black text-[#0F172A]">{l.listingCode}  - ¢ </span>}{l.category}  - ¢ {l.location}  - ¢ {new Date(l.createdAt).toLocaleDateString("en-NG")}</p></div>
                      {(() => { const e = expiryState(l.expiresAt); return e.state === "none" ? null : (
                        <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${e.badge}`}>{e.state === "expired" ? "EXPIRED" : e.state === "soon" ? `EXPIRES IN ${e.days}D` : `EXPIRES IN ${e.days} DAYS`}</span>
                      ); })()}
                      <p className="price">{naira(l.price)}</p>
                      <button onClick={() => setEdit({ ...l })} className="flex items-center gap-1 bg-[#E6F0FF] text-[#1E40AF] font-bold text-sm px-3.5 py-2 rounded-full hover:bg-blue-100"><Pencil size={14} /> Edit</button>
                      <button onClick={() => delListing(l.id)} className="flex items-center gap-1 bg-red-50 text-red-600 font-bold text-sm px-3.5 py-2 rounded-full hover:bg-red-100"><Trash2 size={14} /> Delete</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "bookings" && (
            <div className="grid gap-3">
              {bookings.length === 0 ? <p className="text-center text-slate-700 py-10">No booking requests yet. They appear here only (never publicly) when logged-in users submit the Booking form.</p> :
                bookings.map((b: any) => (
                  <div key={b.id} className={`border-2 rounded-2xl p-4.5 p-4 ${b.isRead ? "border-[#E6F0FF] bg-white" : "border-[#1E40AF]/40 bg-[#E6F0FF]/50"}`}>
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                      <p className="font-bold text-[#1E40AF]">{b.name}{b.phone ? " - " + b.phone : ""} <span className="text-xs font-semibold text-slate-600"> - ¢ {b.type}  - ¢ {new Date(b.createdAt).toLocaleString("en-NG")}</span></p>
                      <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${b.status === "new" ? "bg-[#1E40AF] text-white" : b.status === "contacted" ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`}>{b.status.toUpperCase()}</span>
                    </div>
                    <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">{b.description || " - ”"}</p>
                    <p className="text-xs text-slate-700 mt-1.5 font-medium">{b.location ? `ðŸ“ ${b.location}  - ¢ ` : ""}{Number(b.priceMin) || Number(b.priceMax) ? `${naira(b.priceMin)}  - “ ${naira(b.priceMax)}  - ¢ ` : ""}{b.notifyAt ? `Notify by: ${new Date(b.notifyAt).toLocaleString("en-NG")}` : ""} {!b.isRead && " - ¢ UNREAD"}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {!b.isRead && <button onClick={() => setBooking(b.id, { isRead: true })} className="flex items-center gap-1 text-xs font-bold bg-white border-2 border-[#E6F0FF] text-[#1E40AF] px-3 py-2 rounded-full"><MailOpen size={14} /> Mark as read</button>}
                      {b.status !== "contacted" && <button onClick={() => setBooking(b.id, { status: "contacted", isRead: true })} className="flex items-center gap-1 text-xs font-bold bg-amber-400 text-amber-950 px-3 py-2 rounded-full"><Phone size={14} /> Mark Contacted</button>}
                      {b.status !== "closed" && <button onClick={() => setBooking(b.id, { status: "closed", isRead: true })} className="flex items-center gap-1 text-xs font-bold bg-emerald-500 text-white px-3 py-2 rounded-full"><Check size={14} /> Close</button>}
                      {b.status !== "new" && <button onClick={() => setBooking(b.id, { status: "new" })} className="text-xs font-bold bg-[#E6F0FF] text-[#1E40AF] px-3 py-2 rounded-full">Reopen as New</button>}
                      <button onClick={() => delBooking(b.id)} className="flex items-center gap-1 text-xs font-bold bg-red-50 text-red-600 px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {tab === "payments" && (
            <div className="overflow-x-auto">
              {payments.length === 0 ? <p className="text-center text-slate-700 py-10">No payments yet.</p> : (
                <table className="w-full text-sm min-w-[620px]">
                  <thead><tr className="text-left text-[#1E40AF] border-b-2 border-[#E6F0FF]">{["Reference", "Purpose", "Listing", "Amount", "Status", "Date"].map(h => <th key={h} className="py-3 px-2 font-black text-xs tracking-wide">{h}</th>)}</tr></thead>
                  <tbody>{payments.map((p: any) => <tr key={p.id} className="border-b border-[#E6F0FF]/70"><td className="py-3 px-2 font-mono text-xs">{p.reference}</td><td className="py-3 px-2 font-semibold capitalize">{p.purpose.replace(/_/g, " ")}</td><td className="py-3 px-2">{p.listingId ? `#${p.listingId}` : " - ”"}</td><td className="py-3 px-2 font-black text-[#1E40AF]">{naira(p.amount)}</td><td className="py-3 px-2"><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${p.status === "verified" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{p.status.toUpperCase()}</span></td><td className="py-3 px-2 text-slate-700">{new Date(p.createdAt).toLocaleDateString("en-NG")}</td></tr>)}</tbody>
                </table>
              )}
            </div>
          )}

          {tab === "profile" && profile && (
            <form onSubmit={saveProfile} className="grid gap-3 max-w-lg">
              <p className="text-sm text-slate-700">Your profile phone is pulled under every listing you upload  - ” and only shown to users who paid the unlock fee.</p>
              <label className="text-sm font-bold text-[#1E40AF]">Full name<input className={inp + " mt-1"} value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></label>
              <label className="text-sm font-bold text-[#1E40AF]">Company<input className={inp + " mt-1"} value={profile.company || ""} onChange={e => setProfile({ ...profile, company: e.target.value })} /></label>
              <label className="text-sm font-bold text-[#1E40AF]">Service / Vendor type<input className={inp + " mt-1"} value={profile.serviceType || ""} onChange={e => setProfile({ ...profile, serviceType: e.target.value })} /></label>
              <label className="text-sm font-bold text-[#1E40AF]">Phone (shown after unlock)<input className={inp + " mt-1"} value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} /></label>
              <p className="text-sm text-slate-600">Email: <b>{profile.email}</b>  - ¢ Role: <b className="capitalize">{profile.role.replace("_", " ")}</b>  - ¢ Status: <b className="capitalize">{profile.status}</b></p>
              <button className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3 w-fit px-8">Save Profile</button>
            </form>
          )}
        </div>
      </div>

      {edit && (
        <div className="fixed inset-0 z-[70] bg-black/55 grid place-items-center p-4 overflow-y-auto" onClick={() => setEdit(null)}>
          <form onSubmit={saveEdit} className="bg-white rounded-3xl w-full max-w-lg p-6 grid gap-3 animate-fadeUp" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center"><h3 className="font-display font-bold text-xl text-[#0F172A]">Edit Listing #{edit.id}</h3><button type="button" onClick={() => setEdit(null)} className="w-9 h-9 grid place-items-center rounded-full bg-[#E6F0FF] text-[#1E40AF]"><X size={17} /></button></div>
            <input className={inp} value={edit.nameType} onChange={e => setEdit({ ...edit, nameType: e.target.value })} placeholder="Name / Type" />
            <div className="grid grid-cols-2 gap-3"><input type="number" className={inp} value={edit.price} onChange={e => setEdit({ ...edit, price: e.target.value })} placeholder="Price ₦" /><input className={inp} value={edit.location} onChange={e => setEdit({ ...edit, location: e.target.value })} placeholder="Location" /></div>
            {edit.category === "property" && <input className={inp} value={edit.size || ""} onChange={e => setEdit({ ...edit, size: e.target.value })} placeholder="Size" />}
            {edit.category === "product" && <input className={inp} value={edit.productType || ""} onChange={e => setEdit({ ...edit, productType: e.target.value })} placeholder="Type / Model" />}
            {(edit.category === "accommodation" || edit.category === "hotel") && <div className="grid grid-cols-2 gap-3"><input className={inp} value={edit.waterSource || ""} onChange={e => setEdit({ ...edit, waterSource: e.target.value })} placeholder="Water source" /><input className={inp} value={edit.electricitySource || ""} onChange={e => setEdit({ ...edit, electricitySource: e.target.value })} placeholder="Electricity source" /></div>}
            <textarea rows={3} className={inp} value={edit.description || ""} onChange={e => setEdit({ ...edit, description: e.target.value })} placeholder="Description" />
            <label className="flex items-center gap-2 text-sm font-semibold text-[#1E40AF]"><input type="checkbox" checked={!!edit.isFeatured} onChange={e => setEdit({ ...edit, isFeatured: e.target.checked })} className="accent-[#1E40AF] w-4 h-4" /> Featured listing</label>
            <button className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5">Save Changes</button>
          </form>
        </div>
      )}
    </div>
  );
}


