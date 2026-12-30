"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
type B = { id:number; name:string; phone:string; type:string; budget:string; location:string; details:string; status:string; isRead:boolean; served:boolean; createdAt:string };
export default function NotificationsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<B[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  useEffect(() => { (async () => {
    const me = await fetch("/api/auth/me").then(r => r.json()).catch(() => null);
    if (!me?.user) { router.push("/signin?redirect=/dashboard/admin/notifications"); return; }
    if (me.user.role !== "super_admin") { router.push("/dashboard"); return; }
    const d = await fetch("/api/bookings").then(r => r.json()).catch(() => null);
    setRows(d?.requests || []); setLoading(false);
  })(); }, [router]);
  async function toggle(b: B) {
    const served = !b.served;
    setRows(rs => rs.map(r => r.id === b.id ? { ...r, served, isRead: true } : r));
    await fetch("/api/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: b.id, served }) });
  }
  const shown = rows.filter(r => filter === "all" ? true : filter === "new" ? (!r.isRead && !r.served) : filter === "served" ? r.served : !r.served);
  const newCount = rows.filter(r => !r.isRead && !r.served).length;
  if (loading) return <div className="p-10 text-center font-bold text-slate-500">Loading bookings...</div>;
  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-black text-[#1E40AF]">Booking Notifications {newCount > 0 && <span className="bg-red-500 text-white text-sm px-2.5 py-1 rounded-full align-middle">{newCount} new</span>}</h1>
      <p className="text-sm text-slate-500 mt-1">All bookings, newest first. Tick Served when a booking has been attended to.</p>
      <div className="flex gap-2 mt-5">
        {[["all","All"],["new","New"],["pending","Not served"],["served","Served"]].map(([v,l]) => (
          <button key={v} onClick={() => setFilter(v)} className={filter===v ? "bg-[#1E40AF] text-white font-bold px-4 py-2 rounded-full text-sm" : "bg-slate-100 font-bold px-4 py-2 rounded-full text-sm"}>{l}</button>
        ))}
      </div>
      <div className="overflow-x-auto mt-5 border-2 border-slate-200 rounded-2xl">
        <table className="w-full text-sm min-w-[900px]">
          <thead><tr className="bg-[#1E40AF] text-white text-left">
            <th className="p-3">Served</th><th className="p-3">Date</th><th className="p-3">Client</th><th className="p-3">Phone</th><th className="p-3">Type</th><th className="p-3">Budget</th><th className="p-3">Location</th><th className="p-3">Details</th><th className="p-3">Status</th>
          </tr></thead>
          <tbody>
            {shown.map(b => (
              <tr key={b.id} className={b.served ? "bg-emerald-50 text-slate-400" : (!b.isRead ? "bg-amber-50 font-semibold" : "bg-white")}>
                <td className="p-3"><input type="checkbox" checked={!!b.served} onChange={() => toggle(b)} className="w-5 h-5 accent-emerald-600 cursor-pointer" /></td>
                <td className="p-3 whitespace-nowrap">{new Date(b.createdAt).toLocaleDateString("en-GB")}</td>
                <td className="p-3">{b.name} {!b.isRead && !b.served && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">NEW</span>}</td>
                <td className="p-3 whitespace-nowrap">{b.phone ? <a href={"tel:"+b.phone} className="text-[#1E40AF] font-bold">{b.phone}</a> : "-"}</td>
                <td className="p-3">{b.type}</td><td className="p-3">{b.budget || "-"}</td><td className="p-3">{b.location || "-"}</td>
                <td className="p-3 max-w-[260px]">{b.details || "-"}</td>
                <td className="p-3">{b.served ? "Served" : b.status}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-slate-400 font-bold">No bookings here yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
