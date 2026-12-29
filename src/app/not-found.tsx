import Link from "next/link";
import { Compass, Home } from "lucide-react";
export default function NotFound() {
  return (
    <div className="min-h-[70vh] grid place-items-center px-4 py-20 text-center bg-gradient-to-b from-[#BFDBFE]/70 via-[#F4F7FE] to-[#F4F7FE]">
      <div>
        <Compass className="mx-auto text-[#1E40AF]" size={64} />
        <p className="font-display font-black text-7xl text-[#1E40AF] mt-4">404</p>
        <h1 className="font-display font-bold text-2xl text-[#0F172A]">This page took a detour</h1>
        <p className="text-slate-700 mt-2 max-w-sm mx-auto">The listing or page you are looking for may have moved, sold, or never existed in Bauchi.</p>
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          <Link href="/" className="inline-flex items-center gap-2 bg-[#1E40AF] hover:bg-[#2563EB] text-white font-bold px-6 py-3 rounded-full"><Home size={17} /> Go Home</Link>
          <Link href="/updates" className="inline-flex items-center gap-2 border-2 border-[#1E40AF] text-[#1E40AF] font-bold px-6 py-3 rounded-full hover:bg-[#E6F0FF]">See Updates</Link>
        </div>
      </div>
    </div>
  );
}
