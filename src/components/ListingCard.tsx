import Image from "next/image";
﻿import Link from "next/link";
import { MapPin, Lock, Eye, CalendarDays } from "lucide-react";
import { naira } from "@/lib/helpers";

export type ListingT = {
  id: number; listingCode?: string; category: string; nameType: string; price: number; location: string;
  mediaUrls: string[]; createdAt: string; vendorName?: string; isFeatured?: boolean;
  size?: string; productType?: string; locked?: boolean; phoneLocked?: boolean;
};

export default function ListingCard({ item }: { item: ListingT }) {
  const img = item.mediaUrls?.[0] || "";
  const isLockedMedia = item.locked && item.category !== "product";
  const catLabel = item.category === "accommodation" ? "Accommodation" : item.category === "hotel" ? "Hotel" : item.category === "property" ? "Property" : "Product";
  return (
    <Link href={`/listings/${item.id}`} className="group bg-white rounded-3xl border border-[#E6F0FF] shadow-[0_8px_30px_rgba(11,60,157,0.08)] hover:shadow-[0_16px_40px_rgba(30,94,255,0.18)] hover:-translate-y-1 transition overflow-hidden flex flex-col">
      <div className="relative h-52 overflow-hidden bg-[#E6F0FF]">
        {img ? <Image src={img} alt={item.nameType} width={800} height={600} sizes="(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw" className={`w-full h-full object-cover group-hover:scale-105 transition duration-500 ${isLockedMedia ? "blur-[6px] scale-110" : ""}`} /> : <div className="w-full h-full grid place-items-center text-[#1E40AF] font-bold">No photo</div>}
        <span className="absolute top-3 left-3 bg-[#1E40AF] text-white text-xs font-bold px-3 py-1 rounded-full shadow">{catLabel}</span>
        {item.isFeatured && <span className="absolute top-3 right-3 bg-amber-400 text-amber-950 text-xs font-black px-3 py-1 rounded-full">FEATURED</span>}
        {isLockedMedia && <span className="absolute inset-0 grid place-items-center"><span className="flex flex-col items-center gap-1 bg-white/90 text-[#1E40AF] rounded-2xl px-4 py-3 shadow-xl"><Lock size={20} /><span className="text-xs font-black">PHOTOS LOCKED</span></span></span>}
        {item.category === "product" && item.phoneLocked && <span className="absolute bottom-3 right-3 flex items-center gap-1 bg-black/70 text-white text-[11px] font-bold px-2.5 py-1 rounded-full"><Lock size={11} /> Vendor phone locked</span>}
        {item.listingCode && <span className="absolute bottom-3 left-3 bg-[#0F172A]/85 text-white text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide">ID: {item.listingCode}</span>}
      </div>
      <div className="p-5 flex flex-col gap-2 grow">
        <h3 className="font-display font-bold text-[#0F172A] leading-snug line-clamp-2">{item.nameType}</h3>
        {item.productType && <p className="text-xs text-slate-700 font-medium">{item.productType}</p>}
        {item.size && <p className="text-xs text-slate-700 font-medium">Size: {item.size}</p>}
        <p className="flex items-center gap-1.5 text-sm text-slate-800"><MapPin size={15} className="text-[#1E40AF] shrink-0" /> {item.location}</p>
        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <p className="price">{naira(item.price)}</p>
          <p className="text-[11px] text-slate-600 flex items-center gap-1"><CalendarDays size={12} /> {new Date(item.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p>
        </div>
        <span className="mt-2 flex items-center justify-center gap-2 border-2 border-[#1E40AF] text-[#1E40AF] group-hover:bg-[#1E40AF] group-hover:text-white font-bold text-sm rounded-full py-2.5 transition"><Eye size={16} /> View Listing</span>
      </div>
    </Link>
  );
}

