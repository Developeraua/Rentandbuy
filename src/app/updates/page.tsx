"use client";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import ListingCard, { ListingT } from "@/components/ListingCard";

const TABS = [{ k: "all", l: "All" }, { k: "accommodation", l: "Accommodations" }, { k: "hotel", l: "Hotels" }, { k: "property", l: "Properties" }, { k: "product", l: "Products" }];

export default function UpdatesPage() {
  const [items, setItems] = useState<ListingT[]>([]);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/listings").then(r => r.json()).then(d => setItems(d.listings || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => items.filter(i =>
    (tab === "all" || i.category === tab) &&
    (!q || i.nameType.toLowerCase().includes(q.toLowerCase()) || i.location.toLowerCase().includes(q.toLowerCase()))
  ), [items, tab, q]);
  const per = 9; const pages = Math.max(1, Math.ceil(filtered.length / per));
  const pageItems = filtered.slice((page - 1) * per, page * per);

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#E6F0FF] border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          <p className="text-[#1E40AF] font-black tracking-widest text-xs">LATEST FROM THE MARKETPLACE</p>
          <h1 className="page-title mt-2">Updates</h1>
          <p className="text-slate-800 mt-2">Every new accommodation, property and product  - ” newest first.</p>
        </div>
      </section>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap gap-2">
            {TABS.map(t => <button key={t.k} onClick={() => { setTab(t.k); setPage(1); }} className={`px-5 py-2.5 rounded-full font-bold text-sm transition ${tab === t.k ? "bg-[#1E40AF] text-white shadow-lg shadow-blue-800/25" : "bg-[#E6F0FF] text-[#1E40AF] hover:bg-blue-100"}`}>{t.l}</button>)}
          </div>
          <label className="flex items-center gap-2 rounded-full bg-[#E6F0FF]/70 px-4 min-w-[220px]"><Search size={16} className="text-[#1E40AF]" /><input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search updates..." className="bg-transparent outline-none py-2.5 text-sm w-full" /></label>
        </div>

        {loading ? <div className="grid place-items-center py-24"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>
          : pageItems.length === 0 ? <div className="text-center py-20 bg-[#E6F0FF]/50 rounded-3xl mt-8"><p className="font-display font-bold text-xl text-[#1E40AF]">No updates found</p><p className="text-sm text-slate-700 mt-1">Try another tab or search.</p></div>
          : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">{pageItems.map(i => <ListingCard key={i.id} item={i} />)}</div>}

        {pages > 1 && <div className="flex justify-center gap-2 mt-10">{Array.from({ length: pages }, (_, i) => i + 1).map(p => <button key={p} onClick={() => setPage(p)} className={`w-10 h-10 rounded-full font-bold text-sm ${p === page ? "bg-[#1E40AF] text-white" : "bg-[#E6F0FF] text-[#1E40AF]"}`}>{p}</button>)}</div>}
      </div>
    </div>
  );
}

