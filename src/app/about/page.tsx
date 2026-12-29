import Link from "next/link";
import { GraduationCap, Store, Code2, Home, Phone, Mail, BadgeCheck, Target, Compass, ShieldCheck, ArrowRight } from "lucide-react";
import { FALLBACK_IMAGES } from "@/lib/helpers";
import { ensureSeed, getSettings } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// NOTE: Copy below is the mandated founder/about text, seeded exactly as briefed.
// The Super Admin can edit site content afterwards from the Admin Dashboard (Settings).

export default async function AboutPage() {
  ensureSeed().catch(() => {});
  const settings = await getSettings();
  const founderPhoto = settings.founder_photo || "";
  const viewer = await getCurrentUser();
  const isAdminViewer = viewer?.role === "super_admin";
  return (
    <div className="bg-white">
      <section className="relative overflow-hidden">
        <img loading="lazy" decoding="async" src={FALLBACK_IMAGES.accommodation[3]} alt="Bauchi" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/95 via-[#1E3A8A]/85 to-[#0EA5E9]/55" />
        <div className="relative max-w-7xl mx-auto px-4 py-20 text-white">
          <p className="font-black tracking-widest text-xs text-[#CCE0FF]">ABOUT US</p>
          <h1 className="hero-title mt-3 max-w-2xl">About RENTANDBUY</h1>
          <p className="text-white/85 mt-3 max-w-xl">Find it. Rent it. Buy it. Direct.  - ” Bauchi State's home-grown marketplace for accommodations, properties and products.</p>
        </div>
      </section>

      {/* FOUNDER */}
      <section className="max-w-7xl mx-auto px-4 py-16 grid lg:grid-cols-5 gap-10 items-start">
        <div className="lg:col-span-2 text-center">
          {/* Founder photo  - ” uploaded by the Super Admin (Admin Dashboard â†’ Site Settings) */}
          <div className="relative rounded-[2rem] overflow-hidden border-4 border-[#E6F0FF] shadow-2xl shadow-blue-900/10 bg-gradient-to-br from-[#1E40AF] to-[#1E40AF] aspect-[4/5] grid place-items-center">
            {founderPhoto ? (
              <>
                <img loading="lazy" decoding="async" src={founderPhoto} alt="Aliyu Usman  - ” Founder of RENTANDBUY" className="absolute inset-0 w-full h-full object-cover object-top" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/50 to-transparent pt-16 pb-5 px-6 text-white">
                  <p className="font-display font-black text-2xl">Aliyu Usman</p>
                  <p className="text-white/90 text-sm font-semibold">Founder & Super Admin</p>
                </div>
              </>
            ) : (
              <div className="text-center text-white px-6">
                <div className="w-28 h-28 mx-auto rounded-full bg-white/20 border-4 border-white/40 grid place-items-center font-display font-black text-4xl">AU</div>
                <p className="font-display font-black text-2xl mt-4">Aliyu Usman</p>
                <p className="text-white/80 text-sm font-semibold">Founder & Super Admin</p>
                <p className="text-[11px] text-white/80 mt-2">[ Founder photo  - ” Super Admin can upload it in Admin Dashboard â†’ Site Settings ]</p>
                {isAdminViewer && (
                  <Link href="/dashboard/admin?tab=settings#founder-photo" className="mt-4 inline-flex items-center gap-2 bg-white text-[#1E40AF] font-bold text-sm px-5 py-2.5 rounded-full hover:bg-[#E6F0FF] transition">
                    <ArrowRight size={16} /> Upload founder photo now
                  </Link>
                )}
              </div>
            )}
            <span className="absolute top-4 right-4 bg-amber-400 text-amber-950 text-xs font-black px-3 py-1 rounded-full flex items-center gap-1"><BadgeCheck size={13} /> FOUNDER</span>
          </div>
          <div className="grid gap-2 mt-4 text-left">
            <a href="mailto:rentandbuysite@gmail.com" className="flex items-center gap-2.5 bg-[#E6F0FF] rounded-2xl px-4 py-3 font-semibold text-[#1E40AF] text-sm hover:bg-blue-100"><Mail size={17} className="text-[#1E40AF]" /> rentandbuysite@gmail.com</a>
            <a href="tel:+2349068865057" className="flex items-center gap-2.5 bg-[#E6F0FF] rounded-2xl px-4 py-3 font-semibold text-[#1E40AF] text-sm hover:bg-blue-100"><Phone size={17} className="text-[#1E40AF]" /> 09068865057</a>
          </div>
        </div>

        <div className="lg:col-span-3">
          <p className="text-[#1E40AF] font-black tracking-widest text-xs">MEET THE FOUNDER</p>
          <h2 className="section-title mt-2">Aliyu Usman  - ” the face behind RENTANDBUY</h2>

          {/* Mandated copy (exact) */}
          <div className="mt-6 space-y-4 text-slate-800 leading-relaxed text-[15px] sm:text-base">
            <p><b className="text-[#1E40AF]">Aliyu Usman</b> is a Computer Science student at Abubakar Tafawa Balewa University (ATBU), Bauchi, and the founder of RENTANDBUY. He is the Managing Director of <b>Dikko Clothing and Store</b> and the sole founder of <b>Dikko Devs</b>, the technology team behind this platform.</p>
            <p>For over <b>5 years</b>, Aliyu has successfully run the <b>NEARBY ACCOMMODATION</b> and <b>NEARBY BROKERAGE</b> schemes in Bauchi State  - ” helping students, families and buyers find verified rooms, flats, houses and land, and connecting them directly with trusted vendors and landlords.</p>
            <p>RENTANDBUY was born from that experience: a single, honest place where anyone in Bauchi can browse accommodations, properties and products for free, then unlock the real photos, videos and vendor phone number with one verified service fee  - ” and deal direct, with no confusion.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mt-8">
            {[
              { icon: GraduationCap, t: "ATBU Computer Science", d: "Computer Science student at Abubakar Tafawa Balewa University, Bauchi." },
              { icon: Store, t: "MD, Dikko Clothing and Store", d: "Managing Director of Dikko Clothing and Store, serving Bauchi shoppers daily." },
              { icon: Code2, t: "Sole Founder, Dikko Devs", d: "Founder of Dikko Devs  - ” the development team that built RENTANDBUY." },
              { icon: Home, t: "5+ Years of Brokerage", d: "Running NEARBY ACCOMMODATION & NEARBY BROKERAGE for 5+ years in Bauchi State." },
            ].map(c => (
              <div key={c.t} className="flex gap-3.5 bg-[#E6F0FF]/70 border border-[#1E40AF]/15 rounded-3xl p-5">
                <div className="w-11 h-11 shrink-0 rounded-2xl bg-[#1E40AF] text-white grid place-items-center"><c.icon size={21} /></div>
                <div><h3 className="font-display font-bold text-[#0F172A] text-[15px]">{c.t}</h3><p className="text-sm text-slate-700 leading-relaxed mt-1">{c.d}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT RENT AND BUY  - ” mandated sections */}
      <section className="bg-[#E6F0FF]/70 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="section-title text-center">About Rent and Buy</h2>
          <div className="grid md:grid-cols-3 gap-6 mt-10">
            <div className="bg-white rounded-3xl p-7 shadow-lg shadow-blue-900/5">
              <ShieldCheck className="text-[#1E40AF]" size={30} /><h3 className="font-display font-bold text-lg text-[#0F172A] mt-3">Who We Are</h3>
              <p className="text-sm text-slate-800 leading-relaxed mt-2">RENTANDBUY is a Bauchi State - “based real estate and product marketplace, founded by Aliyu Usman and developed by Dikko Devs. We combine years of on-the-ground brokerage experience with modern technology to make finding a home  - ” or a product  - ” simple, honest and direct.</p>
            </div>
            <div className="bg-white rounded-3xl p-7 shadow-lg shadow-blue-900/5">
              <Target className="text-[#1E40AF]" size={30} /><h3 className="font-display font-bold text-lg text-[#0F172A] mt-3">Our Vision</h3>
              <p className="text-sm text-slate-800 leading-relaxed mt-2">To become the most trusted marketplace in Northern Nigeria  - ” where every listing is real, every vendor is reachable, and every student, family and business can rent or buy with confidence, directly from the source.</p>
            </div>
            <div className="bg-white rounded-3xl p-7 shadow-lg shadow-blue-900/5">
              <Compass className="text-[#1E40AF]" size={30} /><h3 className="font-display font-bold text-lg text-[#0F172A] mt-3">Our Mission</h3>
              <p className="text-sm text-slate-800 leading-relaxed mt-2">To connect renters, buyers and vendors across Bauchi State through clear prices, verified contacts and secure payments  - ” keeping browsing free for everyone while protecting vendor privacy until a verified service fee is paid.</p>
            </div>
          </div>

          <div className="bg-dark-gradient text-white rounded-[2rem] p-8 sm:p-10 mt-10 grid md:grid-cols-2 gap-6 items-center shadow-2xl shadow-blue-950/25">
            <div>
              <h3 className="font-display font-black text-2xl">How RENTANDBUY protects everyone</h3>
              <p className="text-white/85 text-sm leading-relaxed mt-2">Names, prices and locations are always free. Photos, videos and vendor phone numbers stay locked until a service fee is verified server-side through our payment gateway  - ” so vendors' media is respected, and buyers only pay when they are ready to deal direct.</p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Link href="/accommodations" className="bg-white text-[#1E40AF] font-black px-6 py-3.5 rounded-full inline-flex items-center gap-2 hover:bg-[#E6F0FF]">Browse Listings <ArrowRight size={17} /></Link>
              <Link href="/contact" className="bg-[#1E40AF] hover:bg-[#1D4ED8] font-black px-6 py-3.5 rounded-full inline-flex items-center gap-2 border border-white/30">Meet Us / Contact</Link>
            </div>
          </div>
          <p className="text-center text-xs text-slate-600 mt-6">About copy is seeded exactly as briefed; the Super Admin may update wording from the Admin Dashboard afterwards.</p>
        </div>
      </section>
    </div>
  );
}

