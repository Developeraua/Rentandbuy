"use client";
import { useEffect, useState } from "react";
import { Handshake } from "lucide-react";

const DEFAULTS = [
  { src: "https://ibeihkdyznjsoshjggav.supabase.co/storage/v1/object/public/site_pictures/admin/dikko.png", name: "Dikko Clothing and Store", note: "Fashion & tailoring — Bauchi" },
  { src: "https://ibeihkdyznjsoshjggav.supabase.co/storage/v1/object/public/site_pictures/admin/nearby.jpg", name: "Nearby Brokerage", note: "Property brokerage since 2021" },
];

export default function Partners() {
  const [list, setList] = useState<any[] | null>(null);

  useEffect(() => {
    fetch("/api/partners").then(r => r.json()).then(d => setList(d.partners || [])).catch(() => setList([]));
  }, []);

  // Until the Super Admin uploads real logos, show the default brand marks.
  const items = list && list.length > 0
    ? list.map(p => ({ src: p.imageUrl, name: p.name, note: p.note || "Company Partner" }))
    : DEFAULTS;

  return (
    <section className="bg-white border-t-2 border-[#E6F0FF]">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 text-[#1E40AF] font-black tracking-widest text-xs uppercase">
            <Handshake size={16} /> Our Company Partners
          </p>
          <h2 className="font-display font-black text-2xl sm:text-3xl text-[#0F172A] mt-2">Trusted brands behind RENTANDBUY</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-6 mt-8 max-w-4xl mx-auto">
          {items.map(p => (
            <figure key={p.name} className="bg-white border-2 border-[#E6F0FF] hover:border-[#1E40AF]/50 hover:shadow-xl hover:shadow-blue-900/10 hover:-translate-y-1 transition rounded-3xl p-6 text-center">
              <img src={p.src} alt={`${p.name} logo`} width={50} height={50} className="mx-auto h-[50px] w-auto object-contain" loading="lazy" />
              <figcaption className="mt-4">
                <p className="font-display font-bold text-[#0F172A]">{p.name}</p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">{p.note}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

