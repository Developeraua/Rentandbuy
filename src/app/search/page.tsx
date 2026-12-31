"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ListingCard, { ListingT } from "@/components/ListingCard";

function Results() {
  const q = useSearchParams().get("q") || "";
  const [items, setItems] = useState<ListingT[] | null>(null);
  useEffect(() => {
    setItems(null);
    fetch("/api/listings?q=" + encodeURIComponent(q)).then(r => r.json()).then(d => setItems(Array.isArray(d) ? d : d.items || [])).catch(() => setItems([]));
  }, [q]);
  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-display text-2xl font-black text-[#0F172A]">Results for &ldquo;{q}&rdquo;</h1>
      <p className="text-sm text-slate-600 mt-1">{items === null ? "Searching..." : items.length + " listing(s) found"}</p>
      {items !== null && items.length === 0 && <p className="mt-10 text-center text-slate-500 font-semibold">No listings match your search. Try an ID, area, type or price.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">{(items || []).map(i => <ListingCard key={i.id} item={i} />)}</div>
    </main>
  );
}
export default function SearchPage() { return <Suspense><Results /></Suspense>; }
