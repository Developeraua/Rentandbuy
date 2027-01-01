"use client";
import Link from "next/link";
import NotificationBell, { MenuNotificationButton } from "@/components/NotificationBell";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Mail, Phone, Menu as MenuIcon, X, LogIn, UserPlus, LayoutDashboard, LogOut,
  Home, Building2, ShieldCheck, CalendarCheck, Newspaper, BedDouble,
  ShoppingBag, Info, PhoneCall, ChevronRight, SlidersHorizontal, type LucideIcon,
} from "lucide-react";


type NavItem = { href: string; label: string; desc: string; icon: LucideIcon };

const EXPLORE: NavItem[] = [
  { href: "/", label: "Home", desc: "Back to the homepage", icon: Home },
  { href: "/updates", label: "Updates", desc: "Newest listings feed", icon: Newspaper },
  { href: "/accommodations", label: "Accommodations", desc: "Flats, rooms & rentals", icon: BedDouble },
  { href: "/hotels", label: "Hotels", desc: "Hotels, guest houses & short-lets", icon: Building2 },
  { href: "/properties", label: "Properties", desc: "Houses & land for sale", icon: Building2 },
  { href: "/products", label: "Products", desc: "Marketplace goods", icon: ShoppingBag },
  { href: "/booking", label: "Request Page", desc: "Booking request form", icon: CalendarCheck },
  { href: "/about", label: "About", desc: "Founder & our story", icon: Info },
  { href: "/contact", label: "Contact", desc: "Call, WhatsApp or message", icon: PhoneCall },
];

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [founderPhoto, setFounderPhoto] = useState("");
  useEffect(() => {
    if (showAdmin && !founderPhoto) {
      fetch("/api/founder-photo").then(r => r.json()).then(d => setFounderPhoto(d.photo || "")).catch(() => {});
    }
  }, [showAdmin, founderPhoto]);
  const router = useRouter();
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    try { const r = await fetch("/api/auth/me"); const d = await r.json(); setUser(d.user); } catch {}
  };
  useEffect(() => { load(); }, [pathname]);

  // Close the menu on navigation / route change
  useEffect(() => { setMenuOpen(false); }, [pathname]);

  // Close on outside click and Escape
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (menuOpen && navRef.current && !navRef.current.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const signout = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    setUser(null); setMenuOpen(false); router.push("/"); router.refresh();
  };

  const dashHref = user?.role === "super_admin" ? "/dashboard/admin" : user?.role === "vendor" ? "/dashboard/vendor" : "/dashboard";
  const dashLabel = user?.role === "super_admin" ? "Super Admin Dashboard" : user?.role === "vendor" ? "Vendor Dashboard" : "My Dashboard";
  const roleLabel = user?.role === "super_admin" ? "Super Admin" : user?.role === "vendor" ? "Vendor" : "End User";
  const openAdmin = () => { setShowAdmin(true); setMenuOpen(false); };
  const [newCount, setNewCount] = useState(0);
  useEffect(() => { if (user?.role !== "super_admin") return; const load = () => fetch("/api/bookings").then(r => r.json()).then(d => setNewCount((d?.requests || []).filter((b: any) => !b.isRead && !b.served).length)).catch(() => {}); load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [user?.role]);

  return (
    <header className="sticky top-0 z-50">
      {/* Top bar */}
      <div className="bg-gradient-to-r from-[#1E3A8A] via-[#1E40AF] to-[#1D4ED8] text-white text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 h-9 flex items-center justify-between gap-3">
          <a href="mailto:rentandbuysite@gmail.com" className="flex items-center gap-1.5 hover:underline truncate"><Mail size={14} /> rentandbuysite@gmail.com</a>
          <span className="hidden md:inline text-white/80">Bauchi State • Find it. Rent it. Buy it. Direct.</span>
          <a href="tel:+2349068865057" className="flex items-center gap-1.5 hover:underline shrink-0"><Phone size={14} /> 09068865057</a>
        </div>
      </div>

      {/* Main navbar — logo + single Menu */}
      <div ref={navRef} className="relative bg-white/95 backdrop-blur border-b border-[#E6F0FF] shadow-[0_2px_20px_rgba(30,64,175,0.08)]">
        <div className="max-w-7xl mx-auto px-4 h-[72px] flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="RentandBuy home">
            <img loading="lazy" decoding="async" src="https://ibeihkdyznjsoshjggav.supabase.co/storage/v1/object/public/site_pictures/admin/logo.jpeg" alt="RentandBuy logo" className="h-12 w-auto object-contain" />
            <p className="hidden sm:block text-[11px] text-slate-700 font-semibold leading-tight">Bauchi • Rent • Buy<br />Products</p>
          </Link>

          <div className="flex items-center gap-2">
            {user?.role === "vendor" && <NotificationBell />}
            {user?.role === "super_admin" && (<Link href="/dashboard/admin/notifications" aria-label="Booking notifications" className="relative inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-100 hover:bg-amber-200 text-[20px] shrink-0">🔔{newCount > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[11px] font-black min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center">{newCount}</span>}</Link>)}
            <span className="neon-rainbow-wrap hidden sm:inline-flex">
              <Link href="/booking" className="inline-flex items-center gap-1.5 bg-[#1E40AF] hover:bg-[#2563EB] text-white text-[16px] font-bold px-5 py-2.5 rounded-full transition">
                <CalendarCheck size={17} /> Booking
              </Link>
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(o => !o)}
              aria-expanded={menuOpen}
              aria-controls="main-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="inline-flex items-center gap-2 bg-[#0F172A] hover:bg-[#1E3A8A] text-white font-bold text-[16px] pl-4 pr-5 py-2.5 rounded-full shadow-lg shadow-blue-950/25 transition"
            >
              {menuOpen ? <X size={19} /> : <MenuIcon size={19} />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {/* Unified menu panel — contains every page */}
        {menuOpen && (
          <>
            {/* Click-away backdrop (also stops clicks reaching the page behind) */}
            <div
              className="fixed inset-0 z-[60] bg-[#0F172A]/40 backdrop-blur-[2px]"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              id="main-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              className="fixed z-[70] top-[92px] left-3 right-3 sm:left-auto sm:right-6 sm:w-[min(720px,calc(100vw-3rem))] max-h-[calc(100vh-116px)] overflow-y-auto overscroll-contain rounded-[28px] bg-white border-2 border-[#E6F0FF] shadow-2xl shadow-blue-950/25 p-4 sm:p-6 animate-fadeUp"
            >
            <div className="flex items-center justify-between gap-3 px-1 pb-3 border-b border-[#E6F0FF]">
              <p className="font-display font-black text-xl text-[#0F172A]">Menu</p>
              <p className="text-[11px] sm:text-xs font-extrabold text-[#1E40AF] uppercase tracking-[1.4px]">Rent • Buy • Direct</p>
            </div>

            {user?.role === "vendor" && (<div className="px-1 pt-4"><MenuNotificationButton onNavigate={()=>setMenuOpen(false)} /></div>)}
            <p className="px-1 pt-4 pb-2 text-[11px] font-extrabold uppercase tracking-[1.4px] text-[#1E40AF]">Explore RENTANDBUY</p>
            <nav className="grid sm:grid-cols-2 gap-1.5">
              {EXPLORE.map(item => (
                <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-[#E6F0FF] transition">
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-[#E6F0FF] text-[#1E40AF] grid place-items-center group-hover:bg-[#1E40AF] group-hover:text-white transition"><item.icon size={19} /></span>
                  <span className="min-w-0">
                    <span className="block font-bold text-[15px] text-[#0F172A] leading-tight">{item.label}</span>
                    <span className="block text-xs text-slate-700 truncate">{item.desc}</span>
                  </span>
                  <ChevronRight size={16} className="ml-auto shrink-0 text-[#1E40AF] opacity-0 group-hover:opacity-100 transition" />
                </Link>
              ))}
            </nav>

            <div className="grid sm:grid-cols-2 gap-2 pt-4">
              <Link href="/booking" onClick={() => setMenuOpen(false)} className="cta-text inline-flex items-center justify-center gap-2 bg-cta-gradient hover:brightness-110 text-white font-bold px-5 py-3 rounded-full shadow-lg shadow-blue-800/20">
                <CalendarCheck size={18} /> Make a Request
              </Link>
              <button type="button" onClick={openAdmin} className="inline-flex items-center justify-center gap-2 border-2 border-[#1E40AF] text-[#1E40AF] hover:bg-[#E6F0FF] font-bold text-[16px] px-5 py-3 rounded-full transition">
                <ShieldCheck size={18} /> Meet the Admin
              </button>
            </div>

            {/* Control Center — prominent button in the menu, open to all logged-in users */}
                  {user?.role === "super_admin" && (
                    <Link href="/control" onClick={() => setMenuOpen(false)} className="mt-2 flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-amber-950 font-black text-[16px] px-5 py-3.5 rounded-full shadow-lg shadow-amber-500/25 transition">
                      <SlidersHorizontal size={19} /> Control Center <span className="text-[10px] font-black bg-amber-950/20 px-2 py-0.5 rounded-full">SUPER ADMIN</span>
                    </Link>
                  )}

            <div className="mt-4 border-t-2 border-[#E6F0FF] pt-4">
              {user ? (
                <div className="grid gap-3">
                  <div className="flex items-center gap-3 bg-[#E6F0FF] rounded-2xl px-4 py-3">
                    <span className="w-11 h-11 shrink-0 rounded-full bg-[#1E40AF] text-white grid place-items-center font-display font-black text-lg">{user.name?.[0]}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-[#0F172A] truncate">{user.name}</p>
                      <p className="text-xs text-slate-700 truncate">{user.email} • {roleLabel}</p>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <Link href={dashHref} onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-[#1E3A8A] text-white font-bold text-[16px] px-5 py-3 rounded-full transition">
                      <LayoutDashboard size={18} /> {dashLabel}
                    </Link>
                <button type="button" onClick={signout} className="inline-flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-[16px] px-5 py-3 rounded-full transition">
                      <LogOut size={18} /> Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2">
                  <div className="grid sm:grid-cols-2 gap-2">
                    <Link href="/signin" onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold text-[16px] px-5 py-3 rounded-full shadow-lg shadow-blue-800/20 transition">
                      <LogIn size={18} /> Sign In
                    </Link>
                    <Link href="/signup" onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center gap-2 border-2 border-[#1E40AF] text-[#1E40AF] hover:bg-[#E6F0FF] font-bold text-[16px] px-5 py-3 rounded-full transition">
                      <UserPlus size={18} /> Create Account
                    </Link>
                  </div>
                  <p className="text-center text-sm text-slate-700 pt-1">
                    Forgot your password?{" "}
                    <Link href="/forgot-password" onClick={() => setMenuOpen(false)} className="font-bold text-[#1E40AF] hover:underline">Reset it here</Link>
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-[#E6F0FF] pt-3 text-sm font-semibold text-[#0F172A]">
              <a href="mailto:rentandbuysite@gmail.com" className="inline-flex items-center gap-1.5 hover:text-[#1E40AF] transition"><Mail size={15} className="text-[#1E40AF]" /> rentandbuysite@gmail.com</a>
              <a href="tel:+2349068865057" className="inline-flex items-center gap-1.5 hover:text-[#1E40AF] transition"><Phone size={15} className="text-[#1E40AF]" /> 09068865057</a>
            </div>
            </div>
          </>
        )}
      </div>

      {/* Meet the Admin modal */}
      {showAdmin && (
        <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm grid place-items-center p-4" onClick={() => setShowAdmin(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl animate-fadeUp" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start">
              {founderPhoto
                ? <img loading="lazy" decoding="async" src={founderPhoto} alt="Aliyu Usman" className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-[#E6F0FF]" />
                : <div className="w-16 h-16 rounded-2xl bg-cta-gradient text-white grid place-items-center font-display font-black text-xl">AU</div>}
              <button onClick={() => setShowAdmin(false)} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-full bg-[#E6F0FF] text-[#0F172A]"><X size={18} /></button>
            </div>
            <h3 className="font-display font-extrabold text-2xl mt-4 text-[#0F172A]">Meet the Admin</h3>
            <p className="font-bold text-[#1E40AF]">Aliyu Usman — Founder & Super Admin</p>
            <p className="text-slate-800 text-sm leading-relaxed mt-3">Founder of RENTANDBUY and Dikko Devs, and Managing Director of Dikko Clothing and Store. A Computer Science student at ATBU Bauchi with 5+ years running NEARBY ACCOMMODATION and NEARBY BROKERAGE schemes in Bauchi State.</p>
            <div className="grid gap-2 mt-4 text-sm">
              <a href="mailto:rentandbuysite@gmail.com" className="flex items-center gap-2 bg-[#E6F0FF] rounded-xl px-3 py-2.5 font-semibold text-[#0F172A]"><Mail size={16} className="text-[#1E40AF]" /> rentandbuysite@gmail.com</a>
              <a href="tel:+2349068865057" className="flex items-center gap-2 bg-[#E6F0FF] rounded-xl px-3 py-2.5 font-semibold text-[#0F172A]"><Phone size={16} className="text-[#1E40AF]" /> 09068865057 (call / WhatsApp)</a>
            </div>
            <Link href="/about" onClick={() => setShowAdmin(false)} className="mt-4 flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold rounded-full py-3"><ShieldCheck size={16} /> Read Full Story</Link>
          </div>
        </div>
      )}
    </header>
  );
}


