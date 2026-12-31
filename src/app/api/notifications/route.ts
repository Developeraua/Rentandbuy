import { db } from "@/db";
import { notifications, listings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { and, desc, eq, sql } from "drizzle-orm";
import { notifyUser } from "@/lib/notify";
export async function GET(){
  const user=await getCurrentUser();
  if(!user||(user.role!=="vendor"&&user.role!=="super_admin")) return Response.json({items:[],unread:0});
  if(user.role==="vendor"){
    const soon=await db.select().from(listings).where(and(eq(listings.vendorId,user.id),sql`${listings.expiresAt} is not null and ${listings.expiresAt} < now() + interval '3 days'`));
    for(const l of soon) await notifyUser(user.id,"Listing expiring soon",l.listingCode+" ("+l.nameType+") expires "+new Date(l.expiresAt as any).toLocaleDateString()+". Renew it to keep it live.","/dashboard/vendor","exp-"+l.id+"-"+new Date(l.expiresAt as any).toISOString().slice(0,10));
  }
  const items=await db.select().from(notifications).where(eq(notifications.userId,user.id)).orderBy(desc(notifications.id)).limit(30);
  return Response.json({items,unread:items.filter(i=>!i.isRead).length});
}
export async function POST(){
  const user=await getCurrentUser(); if(!user) return Response.json({error:"Sign in required"},{status:401});
  await db.update(notifications).set({isRead:true}).where(eq(notifications.userId,user.id));
  return Response.json({ok:true});
}
