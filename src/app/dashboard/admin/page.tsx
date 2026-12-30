"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LayoutDashboard, Users, Building2, CalendarCheck, CreditCard, MessageSquare, Settings as SettingsIcon, Database, Trash2, Check, Ban, Download, FileSpreadsheet, MailOpen, Star, Handshake, ImagePlus, Link2, RefreshCw } from "lucide-react";
import { naira } from "@/lib/helpers";
import { expiryState, EXPIRY_DAYS } from "@/lib/expiryShared";

type Tab = "overview" | "users" | "listings" | "bookings" | "messages" | "payments" | "partners" | "settings" | "database";

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(undefined);
  const [tab, setTab] = useState<Tab>("overview");
  const [expiryFilter, setExpiryFilter] = useState<"all" | "active" | "soon" | "expired">("all");
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [partners, setPartners] = useState<any[]>([]);
  const [pForm, setPForm] = useState({ name: "", note: "", imageUrl: "" });
  const [founderPhoto, setFounderPhoto] = useState("");
  const [fpSaving, setFpSaving] = useState(false);
  const [pSaving, setPSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [me, u, l, b, m, p, s, pt] = await Promise.all([
      fetch("/api/auth/me").then(r => r.json()),
      fetch("/api/admin/users").then(r => r.json()).catch(() => ({ users: [] })),
      fetch("/api/listings?includeExpired=1").then(r => r.json()),
      fetch("/api/bookings").then(r => r.json()),
      fetch("/api/messages").then(r => r.json()).catch(() => ({ messages: [] })),
      fetch("/api/payments").then(r => r.json()),
      fetch("/api/settings").then(r => r.json()),
      fetch("/api/partners").then(r => r.json()).catch(() => ({ partners: [] })),
    ]);
    const usr = me.user; setUser(usr || null);
    if (!usr) { router.push("/signin?redirect=/dashboard/admin"); return; }
    if (usr.role !== "super_admin") { router.push(usr.role === "vendor" ? "/dashboard/vendor" : "/dashboard"); return; }
    if (usr.status !== "active") { setLoading(false); return; } // pending/suspended admins see the verification notice
    setUsers(u.users || []); setListings(l.listings || []); setBookings(b.requests || []); setMessages(m.messages || []); setPayments(p.payments || []); setSettings(s.settings || {}); setPartners(pt.partners || []);
    loadFounderPhoto();
    setLoading(false);
  };
  useEffect(() => {
    load();
    // Deep-link support: /dashboard/admin?tab=settings#founder-photo
    try {
      const q = new URLSearchParams(window.location.search);
      const t = q.get("tab");
      if (t && ["overview","users","listings","bookings","messages","payments","partners","settings","database"].includes(t)) setTab(t as Tab);
      if (window.location.hash === "#founder-photo") {
        setTab("settings");
        setTimeout(() => document.getElementById("founder-photo")?.scrollIntoView({ behavior: "smooth", block: "center" }), 600);
      }
    } catch {}
  }, []); // eslint-disable-line

  if (user === undefined || loading) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>;
  if (!user) return null;
  if (user.status !== "active") return (
    <div className="min-h-[70vh] grid place-items-center px-4 text-center">
      <div className="max-w-md bg-white border-2 border-[#E6F0FF] rounded-[2rem] p-8 shadow-xl">
        <p className="text-4xl">â³</p>
        <h1 className="font-display font-black text-2xl text-[#0F172A] mt-3">{user.status === "pending" ? "Awaiting verification" : "Account restricted"}</h1>
        <p className="text-slate-700 mt-2">{user.status === "pending" ? "Your Super Admin account is pending verification. The root Super Admin must verify you from the Control Center before you get admin access." : "Your admin account has been restricted. Contact the root Super Admin."}</p>
        <button onClick={() => router.push("/")} className="mt-5 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-7 py-3 rounded-full">Back to Home</button>
      </div>
    </div>
  );

  const verifiedRevenue = payments.filter((p: any) => p.status === "verified").reduce((a: number, p: any) => a + p.amount, 0);
  // Expiry filter for the All Listings tab
  const filteredListings = expiryFilter === "all"
    ? listings
    : listings.filter((l: any) => expiryState(l.expiresAt).state === expiryFilter);
  const patchUser = async (id: number, patch: any) => { await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...patch }) }); setMsg("User updated âœ“"); load(); };
  const delUser = async (id: number, name: string) => { if (!confirm(`Delete user ${name} permanently?`)) return; const r = await fetch(`/api/admin/users?id=${id}`, { method: "DELETE" }); const d = await r.json(); setMsg(r.ok ? "User deleted" : d.error); load(); };
  const delListing = async (id: number) => { if (!confirm("Delete this listing?")) return; await fetch(`/api/listings/${id}`, { method: "DELETE" }); load(); };
  const toggleFeatured = async (l: any) => { await fetch(`/api/listings/${l.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isFeatured: !l.isFeatured }) }); load(); };
  const renewListing = async (l: any) => {
    const r = await fetch(`/api/listings/${l.id}/renew`, { method: "POST" });
    const d = await r.json();
    setMsg(r.ok ? `âœ“ ${l.listingCode || `#${l.id}`} renewed  - ” ${d.message}` : d.error || "Renew failed");
    load();
  };
  const setBooking = async (id: number, patch: any) => { await fetch("/api/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...patch }) }); load(); };
  const delBooking = async (id: number) => { if (!confirm("Delete booking request?")) return; await fetch(`/api/bookings?id=${id}`, { method: "DELETE" }); load(); };
  const readMsg = async (id: number) => { await fetch("/api/messages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }); load(); };
  const delMsg = async (id: number) => { if (!confirm("Delete message?")) return; await fetch("/api/messages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action: "delete" }) }); load(); };
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
    if (r.ok) setMsg("âœ“ Site settings saved  - ” fees, emails & social links updated everywhere.");
  };
  async function loadFounderPhoto() {
    try { const d = await fetch("/api/founder-photo").then(r => r.json()); setFounderPhoto(d.photo || ""); } catch {}
  };
  const onFounderFile = (fl: FileList | null) => {
    if (!fl?.[0]) return;
    const r = new FileReader();
    r.onload = () => setFounderPhoto(String(r.result));
    r.readAsDataURL(fl[0]);
  };
  const saveFounderPhoto = async () => {
    setFpSaving(true);
    const r = await fetch("/api/founder-photo", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photo: founderPhoto }) });
    const d = await r.json();
    setMsg(r.ok ? "âœ“ Founder photo saved  - ” it now shows on the About page and Meet the Admin." : d.error || "Save failed");
    setFpSaving(false);
  };
  const onPartnerFile = (fl: FileList | null) => {
    if (!fl?.[0]) return;
    const r = new FileReader();
    r.onload = () => setPForm(f => ({ ...f, imageUrl: String(r.result) }));
    r.readAsDataURL(fl[0]);
  };
  const savePartner = async (e: React.FormEvent) => {
    e.preventDefault(); setPSaving(true);
    const r = await fetch("/api/partners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pForm) });
    const d = await r.json();
    setMsg(r.ok ? "âœ“ Partner logo uploaded  - ” it now appears above the footer." : d.error || "Upload failed");
    if (r.ok) setPForm({ name: "", note: "", imageUrl: "" });
    setPSaving(false); load();
  };
  const delPartner = async (id: number, name: string) => {
    if (!confirm(`Remove partner "${name}" from the site?`)) return;
    await fetch(`/api/partners?id=${id}`, { method: "DELETE" }); setMsg("âœ“ Partner removed."); load();
  };

  const tabs: { k: Tab; l: string; icon: any }[] = [
    { k: "overview", l: "Overview", icon: LayoutDashboard }, { k: "users", l: "Users & Vendors", icon: Users },
    { k: "listings", l: "All Listings", icon: Building2 }, { k: "bookings", l: "Booking Requests", icon: CalendarCheck },
    { k: "messages", l: "Messages", icon: MessageSquare }, { k: "payments", l: "Payments", icon: CreditCard },
    { k: "partners", l: "Partners", icon: Handshake },
    { k: "settings", l: "Site Settings", icon: SettingsIcon }, { k: "database", l: "Database", icon: Database },
  ];
  const inp = "w-full rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-3.5 py-2.5 text-sm bg-white";
  const roleBadge = (r: string) => r === "super_admin" ? "bg-[#1E40AF] text-white" : r === "vendor" ? "bg-[#1E40AF] text-white" : "bg-[#E6F0FF] text-[#1E40AF]";

  return (
    <div className="bg-[#F4F7FE] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-[#1E40AF] font-black tracking-widest text-xs">SUPER ADMIN DASHBOARD</p>
        <h1 className="font-display font-black text-3xl text-[#0F172A] mt-1">Full control, Aliyu Usman</h1>
        <p className="text-sm text-slate-700">Users, vendors, listings, requests, payments, content & database  - ” everything, in one place.</p>
        {msg && <p className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-sm rounded-2xl px-4 py-3">{msg}</p>}

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-7">
          {[
            { l: "Total Users", v: users.length }, { l: "Vendors", v: users.filter((u: any) => u.role === "vendor").length },
            { l: "Listings Live", v: listings.length }, { l: "Booking Requests", v: bookings.filter((b: any) => b.status === "new").length + " new" },
            { l: "Verified Revenue", v: naira(verifiedRevenue) },
          ].map(s => <div key={s.l} className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-5 shadow-sm"><p className="font-display font-black text-2xl sm:text-3xl text-[#1E40AF] break-all">{s.v}</p><p className="text-sm font-semibold text-slate-700 mt-1">{s.l}</p></div>)}
        </div>

        <div className="flex flex-wrap gap-2 mt-7">
          {tabs.map(t => <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-bold text-[13px] transition ${tab === t.k ? "bg-[#1E40AF] text-white shadow-lg shadow-blue-800/25" : "bg-white border-2 border-[#E6F0FF] text-[#1E40AF] hover:border-[#1E40AF]/50"}`}><t.icon size={15} /> {t.l}</button>)}
        </div>

        <div className="mt-6 bg-white border-2 border-[#E6F0FF] rounded-[2rem] shadow-xl shadow-blue-900/5 p-5 sm:p-7">
          {tab === "overview" && (
            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-[#E6F0FF]/70 rounded-3xl p-6">
                <h3 className="font-display font-bold text-[#0F172A]">Platform at a glance</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-800 font-medium">
                  <li> - ¢ {users.filter((u: any) => u.role === "end_user").length} End Users  - ¢ {users.filter((u: any) => u.role === "vendor").length} Vendors  - ¢ {users.filter((u: any) => u.status === "suspended").length} Suspended</li>
                  <li> - ¢ {listings.filter((l: any) => l.category === "accommodation").length} Accommodations  - ¢ {listings.filter((l: any) => l.category === "property").length} Properties  - ¢ {listings.filter((l: any) => l.category === "product").length} Products</li>
                  <li> - ¢ {bookings.length} booking requests ({bookings.filter((b: any) => b.status === "new").length} new, {bookings.filter((b: any) => b.status === "contacted").length} contacted, {bookings.filter((b: any) => b.status === "closed").length} closed)</li>
                  <li> - ¢ {messages.filter((m: any) => !m.isRead).length} unread contact messages</li>
                  <li> - ¢ {payments.filter((p: any) => p.status === "verified").length} verified payments  - ¢ {payments.filter((p: any) => p.status === "pending").length} pending</li>
                </ul>
              </div>
              <div className="grid gap-3">
                <h3 className="font-display font-bold text-[#0F172A]">Quick actions</h3>
                {[["Manage users & vendors", "users"], ["Review booking requests", "bookings"], ["Edit fees & socials", "settings"], ["Export database (JSON/CSV)", "database"]].map(([l, k]) => (
                  <button key={k} onClick={() => setTab(k as Tab)} className="text-left bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold rounded-2xl px-5 py-3.5 shadow-lg shadow-blue-800/20">{l} â†’</button>
                ))}
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="grid gap-3">
              {users.map((u: any) => (
                <div key={u.id} className="flex flex-wrap items-center gap-3 border-2 border-[#E6F0FF] rounded-2xl p-4">
                  <span className="w-11 h-11 rounded-full bg-[#1E40AF] text-white grid place-items-center font-black">{u.name?.[0]}</span>
                  <div className="grow min-w-[200px]">
                    <p className="font-bold text-[#1E40AF]">{u.name} {u.company ? <span className="text-slate-600 font-semibold text-xs"> - ¢ {u.company}</span> : null}</p>
                    <p className="text-xs text-slate-700">{u.email}  - ¢ {u.phone}{u.serviceType ? `  - ¢ ${u.serviceType}` : ""}</p>
                  </div>
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${roleBadge(u.role)}`}>{u.role.replace("_", " ").toUpperCase()}</span>
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${u.status === "active" ? "bg-emerald-100 text-emerald-700" : u.status === "suspended" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>{u.status.toUpperCase()}</span>
                  {u.id !== user.id && <>
                    {u.status === "suspended"
                      ? <button onClick={() => patchUser(u.id, { status: "active" })} className="flex items-center gap-1 bg-emerald-500 text-white font-bold text-xs px-3 py-2 rounded-full"><Check size={14} /> Approve / Activate</button>
                      : <button onClick={() => patchUser(u.id, { status: "suspended" })} className="flex items-center gap-1 bg-amber-400 text-amber-950 font-bold text-xs px-3 py-2 rounded-full"><Ban size={14} /> Suspend</button>}
                    <button onClick={() => delUser(u.id, u.name)} className="flex items-center gap-1 bg-red-50 text-red-600 font-bold text-xs px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button>
                  </>}
                </div>
              ))}
            </div>
          )}

          {tab === "listings" && (
            <div className="grid gap-3">
              {/* Expiry filter: All / Active / Expiring Soon / Expired */}
              <div className="flex flex-wrap gap-2 items-center">
                {([["all", "All"], ["active", "Active"], ["soon", "Expiring Soon"], ["expired", "Expired"]] as const).map(([k, label]) => (
                  <button key={k} onClick={() => setExpiryFilter(k)}
                    className={`px-4 py-2 rounded-full font-bold text-xs transition ${expiryFilter === k ? "bg-[#1E40AF] text-white shadow-lg shadow-blue-800/25" : "bg-[#E6F0FF] text-[#1E40AF] hover:bg-blue-100"}`}>
                    {label} <span className="opacity-70">({k === "all" ? listings.length : listings.filter(l => expiryState(l.expiresAt).state === k).length})</span>
                  </button>
                ))}
              </div>
              {filteredListings.map((l: any) => {
                const ex = expiryState(l.expiresAt);
                return (
                <div key={l.id} className={`flex flex-wrap items-center gap-3 border-2 rounded-2xl p-3.5 ${ex.state === "expired" ? "border-red-300 bg-red-50/60" : ex.state === "soon" ? "border-amber-300 bg-amber-50/60" : "border-[#E6F0FF]"}`}>
                  <img loading="lazy" decoding="async" src={l.mediaUrls?.[0]} alt="" className="w-16 h-16 rounded-xl object-cover bg-[#E6F0FF]" />
                  <div className="grow min-w-[200px]"><Link href={`/listings/${l.id}`} className="font-bold text-[#1E40AF] hover:underline">{l.nameType}</Link><p className="text-xs text-slate-700 capitalize">{l.listingCode && <span className="font-black text-[#0F172A] not-italic">{l.listingCode}  - ¢ </span>}{l.category}  - ¢ {l.location}  - ¢ by {l.uploaderIsAdmin ? "Super Admin" : (l.vendorName || `#${l.vendorId}`)}</p></div>
                  <p className="price">{naira(l.price)}</p>
                  {/* Expiry badge: Expires in X days / Expiring soon / Expired / No expiry */}
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${ex.badge}`}>
                    {ex.state === "expired" ? "EXPIRED" : ex.state === "soon" ? `EXPIRES IN ${ex.days} DAY${ex.days === 1 ? "" : "S"}` : ex.state === "active" ? `EXPIRES IN ${ex.days} DAYS` : "NO EXPIRY"}
                  </span>
                  {ex.state !== "expired" && <button onClick={() => renewListing(l)} className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-2 rounded-full"><RefreshCw size={14} /> Renew +7d</button>}
                  <button onClick={() => toggleFeatured(l)} className={`flex items-center gap-1 font-bold text-xs px-3 py-2 rounded-full ${l.isFeatured ? "bg-amber-400 text-amber-950" : "bg-[#E6F0FF] text-[#1E40AF]"}`}><Star size={14} /> {l.isFeatured ? "Featured" : "Feature"}</button>
                  <button onClick={() => delListing(l.id)} className="flex items-center gap-1 bg-red-50 text-red-600 font-bold text-xs px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button>
                </div>
                );
              })}
              {filteredListings.length === 0 && <p className="text-center text-slate-700 py-10">No listings match this filter.</p>}
            </div>
          )}

          {tab === "bookings" && (
            <div className="grid gap-3">
              {bookings.length === 0 ? <p className="text-center text-slate-700 py-10">No booking requests yet.</p> : bookings.map((b: any) => (
                <div key={b.id} className={`border-2 rounded-2xl p-4 ${b.isRead ? "border-[#E6F0FF]" : "border-[#1E40AF]/40 bg-[#E6F0FF]/50"}`}>
                  <div className="flex flex-wrap justify-between gap-2"><p className="font-bold text-[#1E40AF]">{b.name}{b.phone ? " - " + b.phone : ""} <span className="text-xs text-slate-600 font-semibold"> - ¢ {b.type}  - ¢ {new Date(b.createdAt).toLocaleString("en-NG")}</span></p><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${b.status === "new" ? "bg-[#1E40AF] text-white" : b.status === "contacted" ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`}>{b.status.toUpperCase()}</span></div>
                  <p className="text-sm text-slate-800 mt-1">{b.description}</p>
                  <p className="text-xs text-slate-700 mt-1 font-medium">{b.location ? `ðŸ“ ${b.location}  - ¢ ` : ""}{Number(b.priceMax) ? `${naira(b.priceMin)}  - “ ${naira(b.priceMax)}` : ""}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {!b.isRead && <button onClick={() => setBooking(b.id, { isRead: true })} className="flex items-center gap-1 text-xs font-bold bg-white border-2 border-[#E6F0FF] text-[#1E40AF] px-3 py-2 rounded-full"><MailOpen size={14} /> Mark read</button>}
                    <button onClick={() => setBooking(b.id, { status: "contacted", isRead: true })} className="text-xs font-bold bg-amber-400 text-amber-950 px-3 py-2 rounded-full">Mark Contacted</button>
                    <button onClick={() => setBooking(b.id, { status: "closed", isRead: true })} className="text-xs font-bold bg-emerald-500 text-white px-3 py-2 rounded-full">Close</button>
                    <button onClick={() => delBooking(b.id)} className="flex items-center gap-1 text-xs font-bold bg-red-50 text-red-600 px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "messages" && (
            <div className="grid gap-3">
              {messages.length === 0 ? <p className="text-center text-slate-700 py-10">No messages yet  - ” the homepage & contact forms save here (and email rentandbuysite@gmail.com).</p> : messages.map((m: any) => (
                <div key={m.id} className={`border-2 rounded-2xl p-4 ${m.isRead ? "border-[#E6F0FF]" : "border-[#1E40AF]/40 bg-[#E6F0FF]/50"}`}>
                  <p className="font-bold text-[#1E40AF]">{m.name} {m.subject ? <span className="text-slate-600 font-semibold text-xs"> - ¢ {m.subject}</span> : null} <span className="text-xs text-slate-600"> - ¢ {new Date(m.createdAt).toLocaleString("en-NG")}</span></p>
                  <p className="text-sm text-slate-800 mt-1">{m.message}</p>
                  <p className="text-xs text-slate-700 mt-1">{m.tel ? `ðŸ“ž ${m.tel} ` : ""}{m.email ? `âœ‰ ${m.email}` : ""}</p>
                  <div className="flex gap-2 mt-3">
                    {!m.isRead && <button onClick={() => readMsg(m.id)} className="flex items-center gap-1 text-xs font-bold bg-white border-2 border-[#E6F0FF] text-[#1E40AF] px-3 py-2 rounded-full"><MailOpen size={14} /> Mark read</button>}
                    <button onClick={() => delMsg(m.id)} className="flex items-center gap-1 text-xs font-bold bg-red-50 text-red-600 px-3 py-2 rounded-full"><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "payments" && (
            <div className="overflow-x-auto">
              {payments.length === 0 ? <p className="text-center text-slate-700 py-10">No payments yet.</p> : (
                <table className="w-full text-sm min-w-[700px]">
                  <thead><tr className="text-left text-[#1E40AF] border-b-2 border-[#E6F0FF]">{["Reference", "User", "Purpose", "Listing", "Amount", "Gateway", "Status"].map(h => <th key={h} className="py-3 px-2 font-black text-xs">{h}</th>)}</tr></thead>
                  <tbody>{payments.map((p: any) => <tr key={p.id} className="border-b border-[#E6F0FF]/70"><td className="py-3 px-2 font-mono text-xs">{p.reference}</td><td className="py-3 px-2">#{p.userId}</td><td className="py-3 px-2 font-semibold capitalize">{p.purpose.replace(/_/g, " ")}</td><td className="py-3 px-2">{p.listingId ? `#${p.listingId}` : " - ”"}</td><td className="py-3 px-2 font-black text-[#1E40AF]">{naira(p.amount)}</td><td className="py-3 px-2 text-slate-700">{p.gateway}</td><td className="py-3 px-2"><span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${p.status === "verified" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{p.status.toUpperCase()}</span></td></tr>)}</tbody>
                </table>
              )}
              <p className="text-xs text-slate-600 mt-3">Total verified revenue: <b className="text-[#1E40AF]">{naira(verifiedRevenue)}</b>  - ¢ Unlock fee currently {naira(Number(settings.unlock_fee || 1000))}  - ¢ Vendor upload fee {naira(Number(settings.vendor_upload_fee || 1000))}</p>
            </div>
          )}

          {tab === "partners" && (
            <div className="grid gap-6 max-w-3xl">
              <div className="bg-[#E6F0FF]/70 rounded-3xl p-5">
                <h3 className="font-display font-bold text-[#0F172A] flex items-center gap-2"><ImagePlus size={19} className="text-[#1E40AF]" /> Upload a Company Partner Logo</h3>
                <p className="text-xs text-slate-700 mt-1">The logo appears in the "Our Company Partners -  section above the footer, shown at 50px. Upload the exact picture file (PNG/JPG) or paste an image URL  - ” it is stored as-is, unedited.</p>
                <form onSubmit={savePartner} className="grid gap-3 mt-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input required className={inp} placeholder="Company name *" value={pForm.name} onChange={e => setPForm({ ...pForm, name: e.target.value })} />
                    <input className={inp} placeholder="Note (e.g. Fashion & tailoring  - ” Bauchi)" value={pForm.note} onChange={e => setPForm({ ...pForm, note: e.target.value })} />
                  </div>
                  <input type="file" accept="image/*" onChange={e => onPartnerFile(e.target.files)} className="text-sm w-full" />
                  <div className="flex items-center gap-2 bg-white rounded-xl px-3 border-2 border-[#E6F0FF]"><Link2 size={15} className="text-[#1E40AF] shrink-0" /><input value={pForm.imageUrl.startsWith("data:") ? "" : pForm.imageUrl} onChange={e => setPForm({ ...pForm, imageUrl: e.target.value })} placeholder=" - ¦or paste an image URL" className="outline-none py-2.5 text-sm w-full" /></div>
                  {pForm.imageUrl && <div className="bg-white rounded-2xl border-2 border-[#E6F0FF] p-4 text-center"><img loading="lazy" decoding="async" src={pForm.imageUrl} alt="Preview" className="mx-auto h-[50px] w-auto object-contain" /><p className="text-[11px] text-slate-500 mt-2">Preview at 50px (exact size shown on the site)</p></div>}
                  <button disabled={pSaving} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5 w-fit px-8 disabled:opacity-60">{pSaving ? "Uploading..." : "Upload Partner Logo"}</button>
                </form>
              </div>
              <div>
                <h3 className="font-display font-bold text-[#0F172A] mb-3">Current Partners ({partners.length})</h3>
                {partners.length === 0 ? <p className="text-sm text-slate-700 bg-[#E6F0FF]/50 rounded-2xl p-4">No uploaded partners yet  - ” the site currently shows the two default brand marks. Upload the first logo above.</p> : (
                  <div className="grid gap-3">
                    {partners.map((p: any) => (
                      <div key={p.id} className="flex flex-wrap items-center gap-3 border-2 border-[#E6F0FF] rounded-2xl p-3.5">
                        <span className="bg-white border border-[#E6F0FF] rounded-xl p-1.5"><img loading="lazy" decoding="async" src={p.imageUrl} alt={p.name} className="h-[50px] w-auto object-contain" /></span>
                        <div className="grow min-w-[160px]"><p className="font-bold text-[#0F172A]">{p.name}</p><p className="text-xs text-slate-700">{p.note || "Company Partner"}</p></div>
                        <button onClick={() => delPartner(p.id, p.name)} className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs px-3 py-2 rounded-full"><Trash2 size={14} /> Remove</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "settings" && (
            <form onSubmit={saveSettings} className="grid gap-5 max-w-2xl">
              <div className="bg-[#E6F0FF]/70 rounded-3xl p-5 grid gap-3">
                <h3 className="font-display font-bold text-[#0F172A]">Service Fees (₦)  - ” admin-configurable</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="text-sm font-bold text-[#1E40AF]">Accommodation / Property unlock fee<input type="number" className={inp + " mt-1"} value={settings.unlock_fee || ""} onChange={e => setSettings({ ...settings, unlock_fee: e.target.value })} /></label>
                  <label className="text-sm font-bold text-[#1E40AF]">Product unlock fee<input type="number" className={inp + " mt-1"} value={settings.product_unlock_fee || ""} onChange={e => setSettings({ ...settings, product_unlock_fee: e.target.value })} /></label>
                  <label className="text-sm font-bold text-[#1E40AF]">Vendor upload fee (per listing)<input type="number" className={inp + " mt-1"} value={settings.vendor_upload_fee || ""} onChange={e => setSettings({ ...settings, vendor_upload_fee: e.target.value })} /></label>
                  <label className="text-sm font-bold text-[#1E40AF]">Booking request fee<input type="number" className={inp + " mt-1"} value={settings.booking_fee || ""} onChange={e => setSettings({ ...settings, booking_fee: e.target.value })} /></label>
                </div>
                <p className="text-xs text-slate-700">Service fees: ₦1,000 to unlock an accommodation/property, ₦200 to unlock a product's vendor phone, ₦1,000 vendor upload per listing, and ₦2,000 booking fee before a request is submitted. All are admin-configurable and apply instantly to new payments.</p>
              </div>
              <div id="founder-photo" className="bg-[#E6F0FF]/70 rounded-3xl p-5 grid gap-3 scroll-mt-24">
                <h3 className="font-display font-bold text-[#0F172A] flex items-center gap-2"><ImagePlus size={19} className="text-[#1E40AF]" /> Founder Photo (Aliyu Usman)</h3>
                <p className="text-xs text-slate-700">Upload the founder's photograph  - ” it appears on the About page founder card and the "Meet the Admin -  modal, stored exactly as uploaded.</p>
                <input type="file" accept="image/*" onChange={e => onFounderFile(e.target.files)} className="text-sm w-full" />
                <div className="flex items-center gap-2 bg-white rounded-xl px-3 border-2 border-[#E6F0FF]"><Link2 size={15} className="text-[#1E40AF] shrink-0" /><input value={founderPhoto.startsWith("data:") ? "" : founderPhoto} onChange={e => setFounderPhoto(e.target.value)} placeholder=" - ¦or paste a photo URL" className="outline-none py-2.5 text-sm w-full" /></div>
                {founderPhoto && (
                  <div className="flex items-center gap-4 bg-white rounded-2xl border-2 border-[#E6F0FF] p-4">
                    <img loading="lazy" decoding="async" src={founderPhoto} alt="Founder preview" className="w-20 h-24 rounded-xl object-cover object-top border border-[#E6F0FF]" />
                    <div className="grid gap-2">
                      <p className="text-xs font-bold text-slate-700">Preview</p>
                      <button type="button" onClick={() => setFounderPhoto("")} className="text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-full w-fit">Clear photo</button>
                    </div>
                  </div>
                )}
                <button type="button" onClick={saveFounderPhoto} disabled={fpSaving} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3 w-fit px-8 disabled:opacity-60">{fpSaving ? "Saving..." : "Save Founder Photo"}</button>
              </div>
              <div className="grid gap-3">
                <h3 className="font-display font-bold text-[#0F172A]">Contact Info</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-sm font-bold text-[#1E40AF]">Site email<input className={inp + " mt-1"} value={settings.site_email || ""} onChange={e => setSettings({ ...settings, site_email: e.target.value })} /></label>
                  <label className="text-sm font-bold text-[#1E40AF]">Admin phone<input className={inp + " mt-1"} value={settings.admin_phone || ""} onChange={e => setSettings({ ...settings, admin_phone: e.target.value })} /></label>
                </div>
                <label className="text-sm font-bold text-[#1E40AF]">Secondary email<input className={inp + " mt-1"} value={settings.secondary_email || ""} onChange={e => setSettings({ ...settings, secondary_email: e.target.value })} /></label>
              </div>
              <div className="grid gap-3">
                <h3 className="font-display font-bold text-[#0F172A]">Social Links</h3>
                {[["facebook", "Facebook URL"], ["instagram", "Instagram URL"], ["google", "Google Business Profile URL"], ["x", "X (Twitter) URL"], ["youtube", "YouTube URL"], ["tiktok", "TikTok URL"], ["whatsapp", "WhatsApp link"]].map(([k, l]) => (
                  <label key={k} className="text-sm font-bold text-[#1E40AF]">{l}<input className={inp + " mt-1"} value={settings[k] || ""} onChange={e => setSettings({ ...settings, [k]: e.target.value })} /></label>
                ))}
              </div>
              <button className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5 w-fit px-10 shadow-lg shadow-blue-800/25">Save Site Settings</button>
            </form>
          )}

          {tab === "database" && (
            <div className="grid gap-5 max-w-2xl">
              <div className="bg-[#0F172A] text-white rounded-3xl p-6">
                <h3 className="font-display font-black text-xl">Full database access</h3>
                <p className="text-white/75 text-sm mt-1.5 leading-relaxed">Super Admin can view, export, edit and delete all records  - ” users, listings (including featured toggle & delete), booking requests, messages and payments are all manageable in the tabs above.</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 text-center">
                  {[["Users", users.length], ["Listings", listings.length], ["Payments", payments.length], ["Messages", messages.length]].map(([l, v]: any) => <div key={l} className="bg-white/10 rounded-2xl py-3"><p className="font-black text-xl">{v}</p><p className="text-[11px] text-white/90 font-bold">{l}</p></div>)}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href="/api/admin/export?format=json" className="inline-flex items-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-3.5 rounded-full shadow-lg shadow-blue-800/25"><Download size={17} /> Export All Data (JSON)</a>
                <a href="/api/admin/export?format=csv" className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-3.5 rounded-full shadow-lg shadow-emerald-500/25"><FileSpreadsheet size={17} /> Export Listings (CSV)</a>
              </div>
              <p className="text-xs text-slate-600">Exports exclude password hashes. In production, restrict these routes to Super Admin only (already enforced server-side) and enable audit logging.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

