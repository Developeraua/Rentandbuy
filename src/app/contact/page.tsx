import Link from "next/link";
import { ensureSeed, getSettings } from "@/lib/seed";
import { Phone, Mail, MapPin, Clock, Send, CalendarCheck } from "lucide-react";
import { FacebookIcon, InstagramIcon, GoogleIcon, WhatsAppIcon } from "@/components/SocialIcons";

export const revalidate = 60;

export default async function ContactPage() {
  ensureSeed().catch(() => {});
  const s = await getSettings();
  // Only profiles with real, linked handles are shown.
  const socials = [
    { label: "Facebook", href: s.facebook || "https://www.facebook.com/profile.php?id=61597417172081", icon: <FacebookIcon size={19} /> },
    { label: "Instagram", href: s.instagram || "https://www.instagram.com/rentandbuyng?dmpr=MWVyNXFyem13bjgwMw==", icon: <InstagramIcon size={19} /> },
    { label: "Google Business Profile", href: s.google || "https://share.google/kPJTXD0k7l9duLcxj", icon: <GoogleIcon size={19} /> },
    { label: "WhatsApp", href: s.whatsapp || "https://wa.me/2349068865057", icon: <WhatsAppIcon size={19} /> },
  ];
  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#E6F0FF] border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          <p className="text-[#1E40AF] font-black tracking-widest text-xs">WE REPLY FAST</p>
          <h1 className="page-title mt-2">Contact Us</h1>
          <p className="text-slate-800 mt-2">Call, email, WhatsApp or send a message  - ” based in Bauchi State, Nigeria.</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-12 grid lg:grid-cols-5 gap-8 items-start">
        <div className="lg:col-span-2 grid gap-4">
          <a href="tel:+2349068865057" className="flex items-center gap-4 bg-[#1E40AF] hover:bg-[#2563EB] text-white rounded-3xl p-5 shadow-lg shadow-blue-800/25 transition">
            <span className="w-12 h-12 rounded-2xl bg-white/20 grid place-items-center shrink-0"><Phone size={22} /></span>
            <span><span className="block text-xs font-bold text-white/75">CALL THE ADMIN</span><span className="font-display font-black text-xl">09068865057</span></span>
          </a>
          <a href={`https://wa.me/2349068865057?text=${encodeURIComponent("Hello RENTANDBUY, I need help finding a property/product in Bauchi.")}`} target="_blank" rel="noreferrer" className="flex items-center gap-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-3xl p-5 shadow-lg shadow-emerald-500/25 transition">
            <span className="w-12 h-12 rounded-2xl bg-white/20 grid place-items-center shrink-0"><WhatsAppIcon size={22} /></span>
            <span><span className="block text-xs font-bold text-white/85">WHATSAPP US</span><span className="font-display font-black text-xl">Chat instantly â†’</span></span>
          </a>
          <div className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-5 grid gap-3">
            <a href="mailto:rentandbuysite@gmail.com" className="flex items-center gap-3 font-semibold text-[#1E40AF] hover:text-[#1E40AF] text-sm sm:text-base"><span className="w-10 h-10 rounded-xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF] shrink-0"><Mail size={18} /></span> rentandbuysite@gmail.com</a>
            <a href={`mailto:${s.secondary_email || "dikko.devs@gmail.com"}`} className="flex items-center gap-3 font-semibold text-[#1E40AF] hover:text-[#1E40AF] text-sm sm:text-base"><span className="w-10 h-10 rounded-xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF] shrink-0"><Send size={18} /></span> {s.secondary_email || "dikko.devs@gmail.com"}</a>
            <p className="flex items-center gap-3 font-semibold text-[#1E40AF] text-sm sm:text-base"><span className="w-10 h-10 rounded-xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF] shrink-0"><MapPin size={18} /></span> Bauchi State, Nigeria</p>
            <p className="flex items-center gap-3 font-semibold text-[#1E40AF] text-sm sm:text-base"><span className="w-10 h-10 rounded-xl bg-[#E6F0FF] grid place-items-center text-[#1E40AF] shrink-0"><Clock size={18} /></span> Mon - “Sat  - ¢ 8:00am  - “ 8:00pm</p>
          </div>
          <div className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-5">
            <p className="font-display font-bold text-[#1E40AF]">Follow RENTANDBUY</p>
            <p className="text-xs text-slate-600 mt-0.5">Social links are editable by the Super Admin.</p>
            <div className="flex flex-wrap gap-2 mt-4">
              {socials.map(soc => <a key={soc.label} href={soc.href} target="_blank" rel="noreferrer" aria-label={soc.label} title={soc.label} className="w-11 h-11 grid place-items-center rounded-full bg-[#1E40AF] hover:bg-[#2563EB] text-white shadow-lg shadow-blue-800/25 transition">{soc.icon}</a>)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 grid gap-6">
          <div className="rounded-3xl overflow-hidden border-2 border-[#E6F0FF] shadow-lg">
            <iframe title="Map of Bauchi State" src="https://www.google.com/maps?q=Bauchi,+Bauchi+State,+Nigeria&output=embed" className="w-full h-[320px]" loading="lazy" />
            <p className="text-xs font-semibold text-slate-700 px-4 py-2.5 bg-[#E6F0FF]/70 flex items-center gap-1.5"><MapPin size={14} className="text-[#1E40AF]" /> Bauchi State, Nigeria  - ” serving ATBU, GRA, Federal Lowcost, Inkil, Sabon Kaura & beyond.</p>
          </div>
          <div className="bg-white border-2 border-[#E6F0FF] rounded-3xl shadow-xl shadow-blue-900/5 p-6 sm:p-8 text-center">
            <CalendarCheck className="mx-auto text-[#1E40AF]" size={44} />
            <h2 className="font-display font-black text-2xl text-[#0F172A] mt-3">Make a Booking Request</h2>
            <p className="text-sm text-slate-700 mt-2 max-w-md mx-auto leading-relaxed">All messages on RENTANDBUY are sent through <b>Booking Requests</b>  - ” tell us what you need (type, location, budget) and our vendors &amp; Super Admin will contact you directly. Open to every visitor, no account needed.</p>
            <Link href="/booking" className="cta-text mt-6 inline-flex items-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-8 py-4 rounded-full shadow-lg shadow-blue-800/25 transition"><CalendarCheck size={20} /> Go to Booking Request</Link>
            <p className="text-xs text-slate-600 mt-4">Prefer to talk? Call or WhatsApp <b>09068865057</b>  - ” or email <b>rentandbuysite@gmail.com</b>.</p>
          </div>
        </div>
      </div>
    </div>
  );
}


