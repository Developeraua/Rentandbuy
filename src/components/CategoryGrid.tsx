"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, Upload, X, Loader2, ImagePlus, Link2, MapPin, CheckCircle2, Hash, Clock } from "lucide-react";
import ListingCard, { ListingT } from "./ListingCard";
import PayButton from "./PayButton";
import { naira, FALLBACK_IMAGES } from "@/lib/helpers";

const META: Record<string, { title: string; tagline: string; fallback: string[] }> = {
  accommodation: { title: "Accommodations", tagline: "Flats, self-contains & family homes for rent across Bauchi  - ” photos unlock after the service fee.", fallback: FALLBACK_IMAGES.accommodation },
  hotel: { title: "Hotels", tagline: "Hotels, guest houses & short-let apartments across Bauchi State  - ” book direct, photos unlock after the service fee.", fallback: FALLBACK_IMAGES.accommodation },
  property: { title: "Properties", tagline: "Houses and land for sale in Bauchi State  - ” full photos & videos unlock after the service fee.", fallback: FALLBACK_IMAGES.property },
  product: { title: "Products", tagline: "Buy quality products from verified Bauchi vendors  - ” photos are free, vendor phone unlocks after the fee.", fallback: FALLBACK_IMAGES.product },
};

export default function CategoryGrid({ category }: { category: string }) {
  const [items, setItems] = useState<ListingT[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(""); const [loc, setLoc] = useState(""); const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [settings, setSettings] = useState<any>({});
  const [showUpload, setShowUpload] = useState(false);
  const [needPay, setNeedPay] = useState(false);
  const [form, setForm] = useState<any>({ nameType: "", productType: "", price: "", location: "", waterSource: "", electricitySource: "", size: "", description: "", imageUrl: "" });
  const [files, setFiles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [successId, setSuccessId] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [a, b, c] = await Promise.all([fetch(`/api/listings?category=${category}`), fetch("/api/auth/me"), fetch("/api/settings")]);
      const ad = await a.json(); const bd = await b.json(); const cd = await c.json();
      setItems(ad.listings || []); setUser(bd.user); setSettings(cd.settings || {});
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [category]);

  const locations = useMemo(() => Array.from(new Set(items.map(i => i.location))), [items]);
  const filtered = items.filter(i =>
    (!q || i.nameType.toLowerCase().includes(q.toLowerCase())) &&
    (!loc || i.location === loc) &&
    (!maxPrice || i.price <= Number(maxPrice))
  );
  const per = 9; const pages = Math.max(1, Math.ceil(filtered.length / per));
  const pageItems = filtered.slice((page - 1) * per, page * per);

  const canUpload = user && (user.role === "vendor" || user.role === "super_admin");
  const uploadFee = Number(settings.vendor_upload_fee || 1000);

  // Preview the auto ID that will be assigned on publish (next per-category number).
  const prefix = category === "accommodation" ? "ACC" : category === "hotel" ? "HTL" : category === "property" ? "PROP" : "PRD";
  const maxSeq = items.reduce((m, i) => {
    const match = i.listingCode?.match(/(\d+)$/);
    return match ? Math.max(m, parseInt(match[1], 10)) : m;
  }, 0);
  const nextId = `RAB-${prefix}-${String(maxSeq + 1).padStart(4, "0")}`;

  const onFiles = (fl: FileList | null) => {
    if (!fl) return;
    Array.from(fl).slice(0, 6).forEach(f => {
      const r = new FileReader();
      r.onload = () => setFiles(prev => [...prev, String(r.result)].slice(0, 6));
      r.readAsDataURL(f);
    });
  };

  const submitUpload = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setSaving(true);
    const mediaUrls = [...files, ...(form.imageUrl ? [form.imageUrl] : [])];
    if (!mediaUrls.length) mediaUrls.push(META[category].fallback[Math.floor(Math.random() * META[category].fallback.length)]);
    try {
      const r = await fetch("/api/listings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, price: Number(form.price), category, mediaUrls }) });
      const d = await r.json();
      if (r.status === 402) { setNeedPay(true); setSaving(false); return; }
      if (!r.ok) throw new Error(d.error || "Upload failed");
      setShowUpload(false); setNeedPay(false); setFiles([]); setForm({ nameType: "", productType: "", price: "", location: "", waterSource: "", electricitySource: "", size: "", description: "", imageUrl: "" });
      setSuccessId(d.idNumber || d.listing?.listingCode || "");
      await load();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  const inp = "w-full rounded-xl border-2 border-[#E6F0FF] focus:border-[#1E40AF] outline-none px-4 py-3 text-sm bg-white";

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#E6F0FF] border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 py-10 text-center">
          <h1 className="page-title">{META[category].title}</h1>
          <p className="text-slate-800 mt-2 max-w-2xl mx-auto text-sm sm:text-base">{META[category].tagline}</p>
          {canUpload && (
            <div className="mt-5 flex justify-center">
              <button onClick={() => { setShowUpload(true); setNeedPay(false); }} className="cta-text inline-flex items-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-7 py-3.5 rounded-full shadow-lg shadow-blue-800/30"><Upload size={19} /> Upload Data</button>
            </div>
          )}
          {user?.role === "end_user" && <p className="mt-4 text-xs font-semibold text-[#1E40AF] bg-white inline-block px-4 py-2 rounded-full border border-blue-200">You are signed in as End User  - ” uploading is for Vendors & Admin only.</p>}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {successId && (
          <div className="mb-6 flex flex-wrap items-center gap-3 bg-emerald-50 border-2 border-emerald-300 rounded-2xl px-5 py-4 animate-fadeUp">
            <CheckCircle2 className="text-emerald-600 shrink-0" size={26} />
            <div className="grow">
              <p className="font-display font-bold text-emerald-800">Listing published successfully!</p>
              <p className="text-sm text-emerald-700">Your auto-generated ID number: <b className="font-black tracking-wide">{successId}</b></p>
            </div>
            <button onClick={() => setSuccessId("")} aria-label="Dismiss" className="w-8 h-8 grid place-items-center rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200"><X size={16} /></button>
          </div>
        )}
        {/* Filters */}
        <div className="bg-white border-2 border-[#E6F0FF] rounded-3xl p-4 shadow-sm grid sm:grid-cols-4 gap-3 mb-8">
          <label className="flex items-center gap-2 rounded-xl bg-[#E6F0FF]/60 px-3"><Search size={17} className="text-[#1E40AF]" /><input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search name..." className="bg-transparent outline-none py-3 text-sm w-full" /></label>
          <label className="flex items-center gap-2 rounded-xl bg-[#E6F0FF]/60 px-3"><MapPin size={17} className="text-[#1E40AF]" /><select value={loc} onChange={e => { setLoc(e.target.value); setPage(1); }} className="bg-transparent outline-none py-3 text-sm w-full"><option value="">All locations</option>{locations.map(l => <option key={l}>{l}</option>)}</select></label>
          <input type="number" value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1); }} placeholder="Max price (Ã¢ - šÂ¦)" className="rounded-xl bg-[#E6F0FF]/60 px-4 py-3 text-sm outline-none" />
          <p className="flex items-center justify-center text-sm font-bold text-[#1E40AF]">{filtered.length} listing{filtered.length !== 1 ? "s" : ""} found</p>
        </div>

        {loading ? <div className="grid place-items-center py-20"><Loader2 className="animate-spin text-[#1E40AF]" size={36} /></div>
          : pageItems.length === 0 ? <div className="text-center py-16 bg-[#E6F0FF]/50 rounded-3xl"><p className="font-display font-bold text-[#1E40AF] text-xl">No listings yet</p><p className="text-sm text-slate-700 mt-1">Try a different search  - ” or a vendor can upload the first one.</p></div>
          : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{pageItems.map(i => <ListingCard key={i.id} item={i} />)}</div>}

        {pages > 1 && (
          <div className="flex justify-center gap-2 mt-10">
            {Array.from({ length: pages }, (_, i) => i + 1).map(p => <button key={p} onClick={() => setPage(p)} className={`w-10 h-10 rounded-full font-bold text-sm ${p === page ? "bg-[#1E40AF] text-white" : "bg-[#E6F0FF] text-[#1E40AF]"}`}>{p}</button>)}
          </div>
        )}
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm overflow-y-auto p-4" onClick={() => setShowUpload(false)}>
          <div className="bg-white rounded-3xl max-w-2xl mx-auto my-6 p-6 sm:p-8 shadow-2xl animate-fadeUp" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-display font-extrabold text-2xl text-[#0F172A]">Upload Data  - ” {META[category].title.slice(0, -1)}</h2>{category !== "property" && category !== "accommodation" && (<p className="text-xs text-slate-700 mt-1">Vendor fee: <b>{naira(uploadFee)}</b> per upload (admin-configurable). {user.role === "super_admin" ? "Admin uploads are free." : "You'll be prompted to pay if no verified fee credit exists."}</p>)}</div>
              <button onClick={() => setShowUpload(false)} className="w-9 h-9 grid place-items-center rounded-full bg-[#E6F0FF] text-[#1E40AF] shrink-0"><X /></button>
            </div>

              {/* Auto listing ID  - ” shown at the top of every upload */}
              <div className="mt-4 flex items-center gap-3 bg-[#0F172A] text-white rounded-2xl px-4 py-3">
                <span className="w-10 h-10 rounded-xl bg-white/10 grid place-items-center shrink-0"><Hash size={20} className="text-[#7DD3FC]" /></span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#CCE0FF]">Listing ID</p>
                  <p className="font-display font-black text-lg tracking-wide leading-tight">{nextId}</p>
                </div>
                <span className="ml-auto text-[11px] font-semibold text-white/70 text-right">Auto-assigned<br />on publish</span>
              </div>

              {/* Auto-expiry notice for admin property/accommodation uploads */}
              {user.role === "super_admin" && (category === "accommodation" || category === "property") && (
                <div className="flex items-center gap-3 bg-amber-50 border-2 border-amber-300 text-amber-900 rounded-2xl px-4 py-3">
                  <Clock size={20} className="shrink-0" />
                  <p className="text-xs font-semibold">
                    <b>Auto-expires after 30 days.</b> This listing will be permanently deleted one week from upload  - ” no date to enter. Renew anytime from the Admin Dashboard.
                  </p>
                </div>
              )}

            {needPay ? (
              <div className="mt-6 text-center bg-[#E6F0FF] rounded-3xl p-6">
                <p className="font-display font-bold text-[#1E40AF] text-lg">Service fee required before upload</p>
                <p className="text-sm text-slate-800 mt-2 max-w-md mx-auto">Vendors pay a one-time service fee per listing upload. Pay {naira(uploadFee)} via Paystack  - ” once verified on the server, your listing can go live. Keep this form open; after payment, press "Publish -  again.</p>
                <div className="mt-5 flex justify-center"><PayButton purpose="vendor_upload_fee" amount={uploadFee} label={`Pay ${naira(uploadFee)} Upload Fee`} user={user} onPaid={() => setNeedPay(false)} /></div>
                <button onClick={() => setNeedPay(false)} className="mt-3 text-sm font-semibold text-[#1E40AF]">Back to form</button>
              </div>
            ) : (
              <form onSubmit={submitUpload} className="grid gap-3 mt-5">
                <input required className={inp} placeholder={category === "product" ? "Name of product *" : "Name / Type *"} value={form.nameType} onChange={e => setForm({ ...form, nameType: e.target.value })} />
                {category === "product" && <input className={inp} placeholder={"Type / Model (e.g. Electronics)"} value={form.productType} onChange={e => setForm({ ...form, productType: e.target.value })} />}
                {category === "property" && <input className={inp} placeholder="Size (e.g. 650 sqm plot)" value={form.size} onChange={e => setForm({ ...form, size: e.target.value })} />}
                <div className="grid sm:grid-cols-2 gap-3">
                  <input required type="number" min={1} className={inp} placeholder="Price (Ã¢ - šÂ¦) *" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                  <input required className={inp} placeholder="Location * (e.g. GRA, Bauchi)" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
                </div>
                {(category === "accommodation" || category === "hotel") && <div className="grid sm:grid-cols-2 gap-3">
                  <input className={inp} placeholder="Water source (Borehole, PHCN water...)" value={form.waterSource} onChange={e => setForm({ ...form, waterSource: e.target.value })} />
                  <input className={inp} placeholder="Electricity source (PHCN, Solar...)" value={form.electricitySource} onChange={e => setForm({ ...form, electricitySource: e.target.value })} />
                </div>}
                <textarea className={inp} rows={4} placeholder="Description..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                <div className="border-2 border-dashed border-[#1E40AF]/40 bg-[#E6F0FF]/50 rounded-2xl p-4">
                  <p className="font-bold text-sm text-[#1E40AF] flex items-center gap-2"><ImagePlus size={17} className="text-[#1E40AF]" /> Photos / Videos</p>
                  <input type="file" accept="image/*,video/*" multiple onChange={e => onFiles(e.target.files)} className="mt-3 text-sm w-full" />
                  <div className="flex items-center gap-2 mt-3 bg-white rounded-xl px-3 border border-[#E6F0FF]"><Link2 size={15} className="text-[#1E40AF]" /><input value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder=" - ¦or paste an image/video URL" className="outline-none py-2.5 text-sm w-full" /></div>
                  {files.length > 0 && <div className="flex gap-2 mt-3 flex-wrap">{files.map((f, i) => f.startsWith("data:video") ? <span key={i} className="text-xs bg-white border border-blue-200 rounded-lg px-2 py-1 font-bold text-[#1E40AF]">Video {i + 1}</span> : <img loading="lazy" decoding="async" key={i} src={f} className="w-16 h-16 rounded-lg object-cover border" alt="" />)}</div>}
                  <p className="text-[11px] text-slate-600 mt-2">In production these upload to Cloudinary/S3. Here they are stored with the listing so the demo works instantly.</p>
                </div>
                {err && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{err}</p>}
                <button disabled={saving} className="bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-60">{saving && <Loader2 className="animate-spin" size={18} />} {saving ? "Publishing..." : "Publish Listing"}</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}



