import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";

import { getSettings } from "@/lib/seed";
import { FacebookIcon, InstagramIcon, GoogleIcon, WhatsAppIcon } from "./SocialIcons";

export default async function Footer() {
  const s = await getSettings();
  // Only profiles with real, linked handles are shown.
  const socials = [
    { i: <FacebookIcon size={17} />, h: s.facebook || "https://www.facebook.com/profile.php?id=61597417172081", l: "Facebook" },
    { i: <InstagramIcon size={17} />, h: s.instagram || "https://www.instagram.com/rentandbuyng?dmpr=MWVyNXFyem13bjgwMw==", l: "Instagram" },
    { i: <GoogleIcon size={17} />, h: s.google || "https://share.google/kPJTXD0k7l9duLcxj", l: "Google Business Profile" },
    { i: <WhatsAppIcon size={17} />, h: s.whatsapp || "https://wa.me/2349068865057", l: "WhatsApp" },
  ];
  return (
    <footer className="bg-[#0F172A] text-white mt-0">
      <div className="max-w-7xl mx-auto px-4 py-14 grid md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <span className="inline-block bg-white rounded-2xl px-3 py-2 shadow-lg shadow-blue-950/30">
            <img loading="lazy" decoding="async" src="https://ibeihkdyznjsoshjggav.supabase.co/storage/v1/object/public/site_pictures/admin/logo.jpeg" alt="RentandBuy logo" className="h-14 w-auto object-contain" />
          </span>
          <p className="text-xs text-white/70 font-semibold mt-2">Bauchi • Rent • Buy • Products</p>
          <p className="text-white/90 text-sm leading-relaxed mt-4">Bauchi State's trusted marketplace for accommodations, properties and products. Find it. Rent it. Buy it. Direct.</p>
          <div className="flex flex-wrap gap-2 mt-5">
            {socials.map((soc, i) => (
              <a key={i} href={soc.h} target="_blank" rel="noreferrer" aria-label={soc.l} title={soc.l} className="w-9 h-9 grid place-items-center rounded-full bg-white/10 hover:bg-[#1E40AF] transition">{soc.i}</a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="font-bold text-[#CCE0FF]">Quick Links</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/80">
            {[["Home","/"],["Updates","/updates"],["Accommodations","/accommodations"],["Hotels","/hotels"],["Properties","/properties"],["Products","/products"],["About Us","/about"],["Contact","/contact"],["Booking","/booking"]].map(([l,h])=>(
              <li key={h+l}><Link href={h} className="hover:text-white hover:underline">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-[#CCE0FF]">Our Services</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/80">
            <li>Student Accommodations</li><li>House & Land Sales</li><li>Property Rentals</li><li>Products Marketplace</li><li>Booking Requests</li><li>Verified Vendor Contacts</li><li>Property Inspection Support</li><li>Brokerage Services</li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-[#CCE0FF]">Contact Info</h4>
          <ul className="mt-4 space-y-3 text-sm text-white/80">
            <li className="flex gap-2"><MapPin size={17} className="text-[#CCE0FF] shrink-0" /> Bauchi State, Nigeria</li>
            <li><a href="mailto:rentandbuysite@gmail.com" className="flex gap-2 hover:text-white"><Mail size={17} className="text-[#CCE0FF] shrink-0" /> rentandbuysite@gmail.com</a></li>
            <li><a href="tel:+2349068865057" className="flex gap-2 hover:text-white"><Phone size={17} className="text-[#CCE0FF] shrink-0" /> 09068865057</a></li>
            <li className="text-white/80">Mon–Sat • 8:00am – 8:00pm</li>
          </ul>
          <span className="neon-rainbow-wrap mt-5"><Link href="/booking" className="inline-flex items-center bg-[#1E40AF] hover:bg-[#2563EB] font-bold text-sm px-5 py-2.5 rounded-full text-white">Book Your Apartment</Link></span>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-white/90">
          <p>Â© 2026 RENTANDBUY. All rights reserved.</p>
          <p>Developed by <span className="text-white font-bold">Dikko Devs</span> • <a href="tel:+2349068865057" className="text-white font-bold hover:underline">09068865057</a></p>
        </div>
      </div>
    </footer>
  );
}


