"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
export default function NotificationBell(){
  const [items,setItems]=useState<any[]>([]); const [unread,setUnread]=useState(0); const [open,setOpen]=useState(false);
  const ref=useRef<HTMLDivElement>(null);
  const load=()=>fetch("/api/notifications").then(r=>r.json()).then(d=>{setItems(d.items||[]);setUnread(d.unread||0)}).catch(()=>{});
  useEffect(()=>{load();const t=setInterval(load,60000);return ()=>clearInterval(t)},[]);
  useEffect(()=>{const h=(e:any)=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};document.addEventListener("click",h);return ()=>document.removeEventListener("click",h)},[]);
  const toggle=()=>{const n=!open;setOpen(n);if(n&&unread>0){fetch("/api/notifications",{method:"POST"}).then(()=>setUnread(0))}};
  return (<div ref={ref} className="relative shrink-0">
    <button onClick={toggle} aria-label="Notifications" className="relative rounded-full bg-white/10 hover:bg-white/20 text-white w-10 h-10 grid place-items-center text-lg transition"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
      {unread>0&&<span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black rounded-full min-w-5 h-5 px-1 grid place-items-center">{unread>9?"9+":unread}</span>}
    </button>
    {open&&<div className="absolute right-0 top-12 w-80 max-w-[85vw] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 text-left">
      <div className="px-4 py-3 font-black text-[#0F172A] border-b border-slate-100">Notifications</div>
      <div className="max-h-80 overflow-y-auto">{items.length===0?<p className="px-4 py-6 text-sm text-slate-500 text-center">No notifications yet.</p>:
        items.map(i=>(<Link key={i.id} href={i.link||"#"} onClick={()=>setOpen(false)} className={"block px-4 py-3 border-b border-slate-50 hover:bg-slate-50 "+(i.isRead?"":"bg-amber-50")}>
          <div className="text-sm font-bold text-[#0F172A]">{i.title}</div>
          {i.body&&<div className="text-xs text-slate-600 mt-0.5">{i.body}</div>}
          <div className="text-[11px] text-slate-400 mt-1">{new Date(i.createdAt).toLocaleString()}</div></Link>))}
      </div></div>}
  </div>);
}

export function MenuNotificationButton({onNavigate}:{onNavigate?:()=>void}){
 const [count,setCount]=useState(0);
 useEffect(()=>{let on=true;
  const load=()=>fetch("/api/notifications").then(r=>r.ok?r.json():null)
   .then(d=>{if(on&&d)setCount(d.unread||0)}).catch(()=>{});
  load();const t=setInterval(load,30000);
  return()=>{on=false;clearInterval(t)}},[]);
 return(<Link href="/dashboard/notifications" onClick={onNavigate}
  className="relative inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-amber-300 hover:text-amber-700 transition">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
  Notifications
  {count>0&&<span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shadow">{count>99?"99+":count}</span>}
 </Link>)}
