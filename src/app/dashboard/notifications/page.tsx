"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type Item={id:number;title:string;message?:string;body?:string;link?:string;isRead?:boolean;createdAt?:string};
export default function NotificationsPage(){
 const [items,setItems]=useState<Item[]>([]);
 const [loading,setLoading]=useState(true);
 useEffect(()=>{fetch("/api/notifications").then(r=>r.ok?r.json():null)
  .then(d=>{if(d)setItems(d.items||[])})
  .catch(()=>{}).finally(()=>setLoading(false))},[]);
 const markAll=async()=>{await fetch("/api/notifications",{method:"POST",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({action:"mark_all_read"})}).catch(()=>{});
  setItems(xs=>xs.map(x=>({...x,isRead:true})))};
 return(<main className="mx-auto max-w-3xl px-4 py-10">
  <div className="flex items-center justify-between mb-6">
   <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
   <button onClick={markAll} className="text-sm font-semibold text-amber-700 hover:underline">Mark all read</button>
  </div>
  {loading?<p className="text-slate-500">Loading...</p>
  :items.length===0?<p className="text-slate-500">No notifications yet. New bookings will appear here.</p>
  :<div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
    {items.map(i=>(<Link key={i.id} href={i.link||"#"}
     className={"block px-5 py-4 border-b border-slate-100 hover:bg-slate-50 "+(i.isRead?"":"bg-amber-50")}>
     <p className="font-semibold text-slate-900">{i.title}</p>
     {(i.message||i.body)&&<p className="text-sm text-slate-600 mt-1">{i.message||i.body}</p>}
     {i.createdAt&&<p className="text-xs text-slate-400 mt-1">{new Date(i.createdAt).toLocaleString()}</p>}
    </Link>))}
   </div>}
 </main>)}
