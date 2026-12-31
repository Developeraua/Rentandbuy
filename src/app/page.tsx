import Link from "next/link";
import { db } from "@/db";
import { listings, users } from "@/db/schema";
import { desc, inArray } from "drizzle-orm";
import { ensureSeed, getSettings } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { notExpiredCondition, maybePurgeExpired } from "@/lib/expiry";
import { naira, FALLBACK_IMAGES } from "@/lib/helpers";
import ListingCard from "@/components/ListingCard";
import HomeCarousel from "@/components/HomeCarousel";
import {
  Building2, Home as HomeIcon, ShoppingBag, CalendarCheck, ShieldCheck, Search, PhoneCall, KeyRound,
  Eye, Target, Compass, Handshake, Landmark, Sofa, Wrench, ArrowRight, BadgeCheck, Sparkles
} from "lucide-react";

export const dynamic = "force-dynamic";

const SERVICES = [
  { icon: HomeIcon, title: "Student Accommodations", desc: "Self-contains and flats near ATBU and campuses across Bauchi." },
  { icon: Building2, title: "House Rentals", desc: "Family homes, duplexes and apartments in GRA, Lowcost & beyond." },
  { icon: KeyRound, title: "Land & Property Sales", desc: "Verified houses and dry land with documents ready for inspection." },
  { icon: ShoppingBag, title: "Products Marketplace", desc: "Electronics, furniture, solar and everyday goods from local vendors." },
  { icon: CalendarCheck, title: "Booking Requests", desc: "Tell us what you need  - â€ vendors and admin contact you directly." },
  { icon: ShieldCheck, title: "Verified Vendors", desc: "Vendor phone numbers unlock only after a verified service fee." },
  { icon: Search, title: "Inspection Support", desc: "We help coordinate viewings so you see the real property first." },
  { icon: Handshake, title: "Brokerage Services", desc: "5+ years of NEARBY ACCOMMODATION / NEARBY BROKERAGE expertise." },
];

export default async function HomePage() {
  ensureSeed().catch(() => {});
  const settings = await getSettings();
  await getCurrentUser(); // keep session warm; booking CTA is open to all visitors
  maybePurgeExpired().catch(() => {}); // auto-delete expired listings
  // Expired listings never display anywhere on the site.
  const all = await db.select().from(listings).where(notExpiredCondition()).orderBy(desc(listings.id)).limit(12);
  const vendorIds = [...new Set(all.map((l: any) => l.vendorId))];
  const allUsers = vendorIds.length ? await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, vendorIds)) : [];
  const vMap = new Map(allUsers.map(u => [u.id, u.name]));
  const decorate = (rows: any[]) => rows.map(r => ({ ...r, vendorName: vMap.get(r.vendorId), locked: r.category !== "product", phoneLocked: true }));
  const newProps = decorate(all.filter(l => l.category !== "product")).slice(0, 6);
  const newProds = decorate(all.filter(l => l.category === "product")).slice(0, 6);
  const featured = decorate(all.filter(l => l.isFeatured)).slice(0, 3);
  const bookHref = "/booking"; // booking is open to every visitor  - â€ pay ÃƒÂ¢ - Å¡Ã‚Â¦2,000 to submit, no sign-up needed
  const heroImg = FALLBACK_IMAGES.property[0];

  return (
    <div className="bg-white">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <img loading="lazy" decoding="async" src={heroImg} alt="Modern home in Bauchi" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/95 via-[#1E3A8A]/85 to-[#2563EB]/55" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#0EA5E9]/25 blur-3xl" />
        <div className="absolute -top-24 left-1/3 w-80 h-80 rounded-full bg-[#3B82F6]/20 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 py-20 sm:py-28 text-white">
          <span className="inline-flex items-center gap-2 bg-white/15 border border-white/30 backdrop-blur rounded-full px-4 py-1.5 text-xs font-bold"><Sparkles size={14} /> Bauchi State  - Â¢ Verified listings  - Â¢ Direct vendors</span>
          <h1 className="hero-title mt-5 max-w-3xl">Find it. Rent it.<br />Buy it. <span className="text-[#CCE0FF]">Direct.</span></h1>
          <p className="mt-4 text-white/85 max-w-xl text-base sm:text-lg">Accommodations, properties and products from trusted Bauchi vendors  - â€ browse free, unlock photos & vendor contacts with a verified service fee of {naira(Number(settings.unlock_fee || 1000))}.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <span className="neon-rainbow-wrap">
              <Link href={bookHref} className="cta-text inline-flex items-center gap-2 bg-cta-gradient hover:brightness-110 transition text-white font-bold px-7 py-4 rounded-full"><CalendarCheck size={20} /> BOOK YOUR APARTMENT</Link>
            </span>
            <Link href="/accommodations" className="cta-text inline-flex items-center gap-2 bg-white text-[#1E40AF] font-bold px-7 py-4 rounded-full hover:bg-[#E6F0FF]"><Eye size={20} /> Browse Listings</Link>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-2 mt-10 text-sm font-semibold text-white/90">
            <span className="flex items-center gap-2"><BadgeCheck size={17} /> Server-verified payments</span>
            <span className="flex items-center gap-2"><PhoneCall size={17} /> 09068865057</span>
            <span className="flex items-center gap-2"><ShieldCheck size={17} /> Locked media stays locked until paid</span>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-[#1E40AF] font-black tracking-widest text-xs">START EXPLORING</p>
          <h2 className="section-title mt-2">Three ways to move, live & shop</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6 mt-10">
          {[
            { href: "/accommodations", title: "Accommodations", desc: "Flats, self-contains & duplexes for rent  - â€ with water & electricity source details on every post.", img: FALLBACK_IMAGES.accommodation[0], icon: HomeIcon },
            { href: "/hotels", title: "Hotels", desc: "Hotels, guest houses & short-lets across Bauchi State  - â€ book direct with verified contacts.", img: FALLBACK_IMAGES.accommodation[1], icon: Building2 },
            { href: "/properties", title: "Properties", desc: "Houses and land for sale across Bauchi State, with sizes and full descriptions.", img: FALLBACK_IMAGES.property[1], icon: Building2 },
            { href: "/products", title: "Products", desc: "Electronics, furniture, solar systems and more  - â€ photos free, vendor phone after fee.", img: FALLBACK_IMAGES.product[3], icon: ShoppingBag },
          ].map(c => (
            <Link key={c.href} href={c.href} className="group relative rounded-3xl overflow-hidden shadow-xl shadow-blue-900/10 h-72 block">
              <img loading="lazy" decoding="async" src={c.img} alt={c.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/95 via-[#1E3A8A]/40 to-transparent" />
              <div className="absolute bottom-0 p-6 text-white">
                <c.icon className="text-[#CCE0FF]" size={28} />
                <h3 className="font-display font-black text-2xl mt-2">{c.title}</h3>
                <p className="text-white/85 text-sm mt-1 line-clamp-2">{c.desc}</p>
                <span className="inline-flex items-center gap-1.5 mt-3 font-bold text-sm bg-[#1E40AF] group-hover:bg-[#2563EB] px-4 py-2 rounded-full">Explore <ArrowRight size={15} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CAROUSELS */}
      <HomeCarousel title="New Properties" subtitle="Newest houses, land & rentals  - â€ tap any card to open its listing." items={newProps} />
      <div className="bg-[#E6F0FF]/70"><HomeCarousel title="New Products" subtitle="Fresh products from Bauchi vendors, newest first." items={newProds} /></div>

      {/* FEATURED */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-14">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div><p className="text-[#1E40AF] font-black tracking-widest text-xs">HAND-PICKED</p><h2 className="section-title mt-1">Featured Listings</h2></div>
            <Link href="/updates" className="font-bold text-[#1E40AF] flex items-center gap-1 hover:underline">See all updates <ArrowRight size={16} /></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">{featured.map((i:any) => <ListingCard key={i.id} item={i} />)}</div>
        </section>
      )}

      {/* VISION & MISSION */}
      <section className="max-w-7xl mx-auto px-4 pb-14 grid md:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-dark-gradient text-white p-8 shadow-xl shadow-blue-950/20">
          <Target className="text-[#CCE0FF]" size={34} />
          <h3 className="font-display font-black text-2xl mt-3">Our Vision</h3>
          <p className="text-white/85 leading-relaxed mt-2">To be Bauchi State's most trusted direct marketplace  - â€ where every student, family and buyer can find a verified home or product, and speak directly to the real vendor without middleman confusion.</p>
        </div>
        <div className="rounded-3xl bg-[#E6F0FF] border-2 border-[#1E40AF]/20 p-8">
          <Compass className="text-[#1E40AF]" size={34} />
          <h3 className="font-display font-black text-2xl mt-3 text-[#0F172A]">Our Mission</h3>
          <p className="text-slate-800 leading-relaxed mt-2">To connect renters, buyers and vendors across Bauchi with clear prices, honest photos and phone-verified contacts  - â€ protected by server-verified service fees that keep the platform free to browse for everyone.</p>
        </div>
      </section>

      {/* SERVICES */}
      <section className="bg-[#0F172A] py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center"><p className="text-[#CCE0FF] font-black tracking-widest text-xs">WHAT WE DO</p><h2 className="font-display font-black text-3xl text-white mt-2">Our Services</h2></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
            {SERVICES.map(s => (
              <div key={s.title} className="bg-white rounded-3xl p-6 shadow-lg hover:-translate-y-1 transition">
                <div className="w-12 h-12 rounded-2xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF]"><s.icon size={24} /></div>
                <h3 className="font-display font-bold text-[#0F172A] mt-4">{s.title}</h3>
                <p className="text-sm text-slate-700 leading-relaxed mt-1.5">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW PAYWALL WORKS */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <h2 className="section-title text-center">Browse free. Unlock direct.</h2>
        <div className="grid md:grid-cols-3 gap-6 mt-10">
          {[
            { n: "1", t: "Browse free", d: "Name, price and location are always free on every listing. Product photos are free too." },
            { n: "2", t: `Pay ${naira(Number(settings.unlock_fee || 1000))} service fee`, d: "One verified Paystack payment per listing unlocks its photos/videos (for homes) and the vendor's phone number." },
            { n: "3", t: "Contact directly", d: "Call the vendor, book an inspection, and deal direct  - â€ no hidden middleman charges after unlock." },
          ].map(s => (
            <div key={s.n} className="relative bg-white border-2 border-[#E6F0FF] rounded-3xl p-7 shadow-sm text-center">
              <span className="absolute -top-4 left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-[#1E40AF] text-white font-black grid place-items-center shadow-lg">{s.n}</span>
              <h3 className="font-display font-bold text-lg text-[#0F172A] mt-3">{s.t}</h3><p className="text-sm text-slate-700 leading-relaxed mt-2">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BOOKING REQUEST CTA  - â€ all messages now go through the booking request flow */}
      <section className="max-w-7xl mx-auto px-4 pb-20 grid lg:grid-cols-5 gap-8 items-center">
        <div className="lg:col-span-2">
          <p className="text-[#1E40AF] font-black tracking-widest text-xs">MAKE A REQUEST</p>
          <h2 className="section-title mt-2">Looking for something specific in Bauchi?</h2>
          <p className="text-slate-800 mt-3 leading-relaxed">Tell us the type, location and budget through a <b>Booking Request</b>  - â€ it goes straight to our vendors and the Super Admin, who contact you directly. No sign-up needed.</p>
          <div className="mt-5 grid gap-3 text-sm">
            <span className="flex items-center gap-2.5 bg-[#E6F0FF] rounded-2xl px-4 py-3 font-semibold text-[#1E40AF]"><Landmark size={18} className="text-[#1E40AF]" /> Based in Bauchi State, Nigeria</span>
            <span className="flex items-center gap-2.5 bg-[#E6F0FF] rounded-2xl px-4 py-3 font-semibold text-[#1E40AF]"><Sofa size={18} className="text-[#1E40AF]" /> Accommodations  - Â¢ Properties  - Â¢ Products</span>
            <span className="flex items-center gap-2.5 bg-[#E6F0FF] rounded-2xl px-4 py-3 font-semibold text-[#1E40AF]"><Wrench size={18} className="text-[#1E40AF]" /> Built by Dikko Devs</span>
          </div>
        </div>
        <div className="lg:col-span-3 bg-dark-gradient text-white rounded-3xl shadow-xl shadow-blue-950/20 p-6 sm:p-10 text-center">
          <CalendarCheck className="mx-auto text-[#CCE0FF]" size={44} />
          <h3 className="font-display font-black text-2xl sm:text-3xl mt-4">Send a Booking Request</h3>
          <p className="text-white/85 leading-relaxed mt-2 max-w-md mx-auto">Open to every visitor  - â€ fill the request form and complete a secure {naira(Number(settings.booking_fee || 2000))} service fee. Your request reaches vendors & admin instantly, never public.</p>
          <div className="mt-6 flex justify-center">
            <span className="neon-rainbow-wrap">
              <Link href="/booking" className="cta-text inline-flex items-center gap-2 bg-cta-gradient hover:brightness-110 transition text-white font-bold px-8 py-4 rounded-full"><CalendarCheck size={20} /> Make a Booking Request</Link>
            </span>
          </div>
          <p className="text-xs text-white/70 mt-4">Guests welcome  - â€ no account required to request.</p>
        </div>
      </section>
    </div>
  );
}




