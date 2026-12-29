"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import ListingCard, { ListingT } from "./ListingCard";

export default function HomeCarousel({ title, subtitle, items }: { title: string; subtitle: string; items: ListingT[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(0);

  const scrollToIdx = (i: number) => {
    const el = trackRef.current; if (!el) return;
    const card = el.children[i] as HTMLElement | undefined; if (!card) return;
    el.scrollTo({ left: card.offsetLeft - 16, behavior: "smooth" });
    setIndex(i);
  };
  useEffect(() => {
    if (!playing || items.length < 2) return;
    const t = setInterval(() => setIndex(prev => { const n = (prev + 1) % items.length; scrollToIdx(n); return n; }), 3800);
    return () => clearInterval(t);
  }, [playing, items.length]);

  if (!items.length) return null;
  return (
    <section className="py-12 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 flex items-end justify-between gap-3 flex-wrap">
        <div><p className="text-[#1E40AF] font-black tracking-widest text-xs">JUST LISTED</p><h2 className="section-title mt-1">{title}</h2><p className="text-sm text-slate-700 mt-1">{subtitle}</p></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setPlaying(!playing)} className="w-10 h-10 rounded-full bg-white border-2 border-[#E6F0FF] text-[#1E40AF] grid place-items-center hover:border-[#1E40AF]" aria-label="Pause autoplay">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <button onClick={() => scrollToIdx(Math.max(0, index - 1))} className="w-10 h-10 rounded-full bg-white border-2 border-[#E6F0FF] text-[#1E40AF] grid place-items-center hover:border-[#1E40AF]"><ChevronLeft size={18} /></button>
          <button onClick={() => scrollToIdx(Math.min(items.length - 1, index + 1))} className="w-10 h-10 rounded-full bg-[#1E40AF] text-white grid place-items-center hover:bg-[#2563EB]"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div ref={trackRef} className="mt-8 flex gap-5 overflow-x-auto no-scrollbar snap-x px-4 sm:px-[max(1rem,calc((100vw-80rem)/2+1rem))] pb-2">
        {items.map(i => <div key={i.id} className="snap-start shrink-0 w-[300px] sm:w-[340px]"><ListingCard item={i} /></div>)}
      </div>
      <div className="flex justify-center gap-1.5 mt-3">{items.map((_, i) => <button key={i} onClick={() => scrollToIdx(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-7 bg-[#1E40AF]" : "w-2 bg-[#1E40AF]/30"}`} aria-label={`Go to ${i + 1}`} />)}</div>
    </section>
  );
}
