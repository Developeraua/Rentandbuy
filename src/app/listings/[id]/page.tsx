import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/db";
import { listings, users, unlocks, payments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";
import { naira } from "@/lib/helpers";
import PayButton from "@/components/PayButton";
import { MapPin, Lock, Phone, MessageCircle, Droplets, Zap, Ruler, Tag, CalendarDays, ShieldCheck, Building2, Play, ChevronLeft, BadgeCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ListingDetail({ params }: { params: Promise<{ id: string }> }) {
  await ensureSeed();
  const { id } = await params;
  const settings = await getSettings();
  const user = await getCurrentUser();
  const rows = await db.select().from(listings).where(eq(listings.id, Number(id))).limit(1);
  if (!rows[0]) notFound();
  const l = rows[0];
  const vRows = await db.select().from(users).where(eq(users.id, l.vendorId)).limit(1);
  const vendor = vRows[0];
  // Expired listings are hidden from visitors (owner/admin can still view to renew).
  const isExpired = !!l.expiresAt && new Date(l.expiresAt) <= new Date();
  const canSeeExpired = !!(user && (user.id === l.vendorId || user.role === "super_admin"));
  if (isExpired && !canSeeExpired) notFound();
  // Category paywall toggle OFF (Control Center) => free access for everyone.
  const freeAccess = settings[`paywall_${l.category}`] === "0";
  let unlocked = freeAccess || !!(user && (user.id === l.vendorId || user.role === "super_admin"));
  if (user && !unlocked) {
    const u = await db.select().from(unlocks).where(and(eq(unlocks.userId, user.id), eq(unlocks.listingId, l.id))).limit(1);
    unlocked = !!u[0];
  }
  if (!user && !unlocked) { const gk = (await cookies()).get("guest_pay_key")?.value; if (gk) { const gp = await db.select().from(payments).where(and(eq(payments.guestKey, gk), eq(payments.listingId, l.id), eq(payments.purpose, "listing_unlock"), eq(payments.status, "verified"))).limit(1); unlocked = !!gp[0]; } }
  const isProduct = l.category === "product";
  const isAdminUpload = vendor?.role === "super_admin";
  const isRealEstate = l.category === "accommodation" || l.category === "property";
  // Accommodations & properties: ALL uploader details (name, company, phone) stay
  // locked until a verified payment — for both vendor and admin uploads.
  // ALL categories: the uploader's identity is locked until a verified payment.
  const profileLocked = !unlocked;
  const mediaLocked = !isProduct && !unlocked;
  const phoneLocked = !unlocked;
  // Products have their own lower service fee; accommodations/properties use unlock_fee.
  const unlockFee = isProduct
    ? Number(settings.product_unlock_fee || 200)
    : Number(settings.unlock_fee || 1000);
  const media: string[] = l.mediaUrls || [];
  const catLabel = l.category === "accommodation" ? "Accommodation" : l.category === "hotel" ? "Hotel" : l.category === "property" ? "Property" : "Product";
  const backHref = l.category === "accommodation" ? "/accommodations" : l.category === "hotel" ? "/hotels" : l.category === "property" ? "/properties" : "/products";
  const isVideo = (u: string) => u.startsWith("data:video") || /\.(mp4|webm|mov)(\?|$)/i.test(u);

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="inline-flex items-center gap-1 font-bold text-[#1E40AF] hover:underline text-sm"><ChevronLeft size={17} /> Back to {catLabel}s</Link>
          {l.listingCode && (
            <span className="inline-flex items-center gap-1.5 bg-[#0F172A] text-white text-xs font-black px-3.5 py-2 rounded-full tracking-wide">
              <Tag size={14} className="text-[#7DD3FC]" /> Listing ID: {l.listingCode}
            </span>
          )}
        </div>

        <div className="grid lg:grid-cols-5 gap-8 mt-5 items-start">
          {/* Media gallery */}
          <div className="lg:col-span-3">
            <div className="relative rounded-3xl overflow-hidden border-2 border-[#E6F0FF] shadow-xl shadow-blue-900/5 bg-[#E6F0FF] aspect-[16/10]">
              {media[0] ? (isVideo(media[0]) && !mediaLocked
                ? <video src={media[0]} controls className="w-full h-full object-cover" poster="" />
                : <img src={media[0]} alt={l.nameType} className={`w-full h-full object-cover ${mediaLocked ? "blur-[7px] scale-110" : ""}`} />)
                : <div className="w-full h-full grid place-items-center font-bold text-[#1E40AF]">No media</div>}
              <span className="absolute top-4 left-4 bg-[#1E40AF] text-white text-xs font-black px-3 py-1.5 rounded-full">{catLabel.toUpperCase()}</span>
              {mediaLocked && <div className="absolute inset-0 grid place-items-center p-4"><div className="bg-white/95 rounded-3xl px-6 py-5 text-center shadow-2xl max-w-xs"><Lock className="mx-auto text-[#1E40AF]" size={28} /><p className="font-display font-black text-[#1E40AF] mt-2">Photos & videos locked</p><p className="text-xs text-slate-700 mt-1">Pay the one-time {naira(unlockFee)} service fee to view full media.</p></div></div>}
              {!mediaLocked && media[0] && isVideo(media[0]) === false && unlocked && <span className="absolute bottom-4 right-4 bg-black/60 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1"><Play size={12} /> {media.length} media file{media.length !== 1 ? "s" : ""}</span>}
            </div>
            <div className="grid grid-cols-4 gap-3 mt-3">
              {media.slice(0, 4).map((m, i) => (
                <div key={i} className="relative rounded-2xl overflow-hidden border-2 border-[#E6F0FF] aspect-[4/3] bg-[#E6F0FF]">
                  {isVideo(m) ? <div className="w-full h-full grid place-items-center text-[#1E40AF]"><Play />{mediaLocked && <span className="absolute inset-0 backdrop-blur-sm bg-white/30" />}</div>
                    : <img src={m} alt="" className={`w-full h-full object-cover ${mediaLocked ? "blur-[5px] scale-110" : ""}`} />}
                  {mediaLocked && <span className="absolute inset-0 grid place-items-center text-[#1E40AF]"><Lock size={18} /></span>}
                </div>
              ))}
            </div>

            <div className="mt-8 bg-white border-2 border-[#E6F0FF] rounded-3xl p-6 sm:p-8">
              <h2 className="font-display font-bold text-xl text-[#0F172A]">Description</h2>
              <p className="text-slate-800 leading-relaxed mt-3 whitespace-pre-wrap">{l.description || "No description provided by the vendor yet. Contact the vendor after unlocking to ask for more details."}</p>
              {(l.waterSource || l.electricitySource) && (
                <div className="grid sm:grid-cols-2 gap-3 mt-6">
                  {l.waterSource && <p className="flex items-center gap-2.5 bg-[#E6F0FF]/70 rounded-2xl px-4 py-3 text-sm font-semibold text-[#1E40AF]"><Droplets size={18} className="text-[#1E40AF]" /> Water: {l.waterSource}</p>}
                  {l.electricitySource && <p className="flex items-center gap-2.5 bg-[#E6F0FF]/70 rounded-2xl px-4 py-3 text-sm font-semibold text-[#1E40AF]"><Zap size={18} className="text-[#1E40AF]" /> Electricity: {l.electricitySource}</p>}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-2 grid gap-5 lg:sticky lg:top-32">
            <div className="bg-white border-2 border-[#E6F0FF] rounded-3xl shadow-xl shadow-blue-900/5 p-6">
              <p className="flex items-center gap-1.5 text-xs font-bold text-slate-600"><CalendarDays size={14} /> Listed {new Date(l.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</p>
              {l.listingCode && (
                <p className="mt-2 inline-flex items-center gap-1.5 bg-[#0F172A] text-white text-xs font-black px-3 py-1.5 rounded-full tracking-wide">
                  <Tag size={13} className="text-[#7DD3FC]" /> ID: {l.listingCode}
                </p>
              )}
              <h1 className="font-display font-black text-2xl text-[#0F172A] leading-tight mt-2">{l.nameType}</h1>
              {l.productType && <p className="text-sm text-slate-700 font-medium mt-1 flex items-center gap-1.5"><Tag size={14} className="text-[#1E40AF]" /> {l.productType}</p>}
              <p className="price price-lg mt-4">{naira(l.price)}</p>
              <p className="flex items-center gap-1.5 text-slate-800 font-medium mt-2"><MapPin size={17} className="text-[#1E40AF]" /> {l.location}, Bauchi State</p>
              {l.size && <p className="flex items-center gap-1.5 text-sm text-slate-700 font-medium mt-2"><Ruler size={16} className="text-[#1E40AF]" /> Size: {l.size}</p>}

              <div className="border-t border-[#E6F0FF] mt-5 pt-5">
                {unlocked ? (
                  <div className="grid gap-3">
                    <p className="flex items-center gap-2 font-black text-emerald-600 text-sm"><BadgeCheck size={18} /> {freeAccess ? "Free access — payment gateway bypassed by Admin" : "Unlocked — full access granted"}</p>
                    <a href={`tel:${vendor?.phone}`} className="flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-black rounded-full py-3.5"><Phone size={18} /> {vendor?.phone}</a>
                    {vendor?.phone && <a href={`https://wa.me/${vendor.phone.replace(/^0/, "234")}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-full py-3"><MessageCircle size={18} /> Chat on WhatsApp</a>}
                  </div>
                ) : (
                  <div id="unlock-cta" className="grid gap-3 scroll-mt-32">
                    <p className="text-sm font-bold text-[#1E40AF] flex items-center gap-2"><Lock size={16} className="text-[#1E40AF]" /> {isProduct ? "Vendor details & phone locked" : "Uploader profile, direct phone & media locked"}</p>
                    <p className="text-xs text-slate-700 leading-relaxed">One verified service fee of <b>{naira(unlockFee)}</b> unlocks this listing for your account — forever, on every device you sign in with. Every detail of this post's uploader (name, company and phone) is totally hidden until payment is verified.</p>
                    <PayButton listingId={l.id} purpose="listing_unlock" amount={unlockFee} label={`Unlock for ${naira(unlockFee)}`} user={user ? { id: user.id } : null} className="cta-text w-full inline-flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-4 rounded-full shadow-lg shadow-blue-800/30" />
                    {!user && <p className="text-[11px] text-center text-slate-600">You'll be asked to Pay securely with card or transfer. No account needed.</p>}
                  </div>
                )}
                <Link href={user ? "/booking" : "/signin?redirect=/booking"} className="mt-3 flex items-center justify-center gap-2 border-2 border-[#1E40AF] text-[#1E40AF] hover:bg-[#E6F0FF] font-bold rounded-full py-3 text-sm w-full">Make a Booking Request</Link>
              </div>
            </div>

            {profileLocked ? (
              <div className="relative bg-[#0F172A] border-2 border-[#1E3A8A] rounded-3xl p-6 overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[#1E40AF]/40 blur-2xl" />
                <div className="relative">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 text-white grid place-items-center"><Lock size={22} /></div>
                    <div>
                      <p className="font-display font-extrabold text-white flex items-center gap-2">Uploader Profile Locked <ShieldCheck size={15} className="text-[#7DD3FC]" /></p>
                      <p className="text-xs text-white/70">Posted by a verified RENTANDBUY uploader</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2 select-none" aria-hidden="true">
                    <div className="h-3.5 rounded-full bg-white/20 w-3/4 blur-[3px]" />
                    <div className="h-3 rounded-full bg-white/15 w-1/2 blur-[3px]" />
                    <div className="h-3 rounded-full bg-white/10 w-2/3 blur-[3px]" />
                  </div>
                  <p className="text-xs text-[#CCE0FF] mt-4 leading-relaxed">Every detail of this uploader — name, company and direct phone number — stays hidden until the <b>{naira(unlockFee)} service fee</b> is verified. Only after payment does the full uploader profile and contact button appear here.</p>
                  <a href="#unlock-cta" className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-cta-gradient text-white font-bold text-[16px] px-5 py-3 rounded-full shadow-lg shadow-blue-950/40"><Lock size={16} /> Unlock Uploader Profile — {naira(unlockFee)}</a>
                  <p className="text-[11px] text-white/50 mt-3 flex items-center gap-1.5"><Building2 size={13} /> Listing ID #{l.id} • Server-verified via Paystack</p>
                </div>
              </div>
            ) : (
              <div className="bg-[#E6F0FF]/70 border-2 border-[#1E40AF]/15 rounded-3xl p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#1E40AF] text-white grid place-items-center font-display font-black">{(vendor?.name || "V")[0]}</div>
                  <div><p className="font-display font-bold text-[#1E40AF]">{vendor?.name || "RENTANDBUY Vendor"}</p><p className="text-xs text-slate-700">{isAdminUpload ? "Verified Uploader" : vendor?.company ? `${vendor.company} • ` : ""}{catLabel} Vendor</p></div>
                </div>
                <p className="text-xs text-slate-700 mt-3 flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500" /> Phone is pulled from the uploader's profile and shown only after a verified fee.</p>
                <p className="text-xs text-slate-700 mt-1.5 flex items-center gap-1.5"><Building2 size={14} className="text-[#1E40AF]" /> Listing ID #{l.id} • Verified server-side payments via Paystack</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

