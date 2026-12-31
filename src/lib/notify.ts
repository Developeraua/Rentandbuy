import { db } from "@/db";
import { notifications, users } from "@/db/schema";
import { eq } from "drizzle-orm";
export async function notifyUser(userId:number,title:string,body="",link="",dedupe?:string){
  try{ await db.insert(notifications).values({userId,title,body,link,dedupe:dedupe||null}).onConflictDoNothing(); }catch{}
}
export async function notifyAdmins(title:string,body="",link=""){
  try{ const admins=await db.select({id:users.id}).from(users).where(eq(users.role,"super_admin"));
    for(const a of admins) await notifyUser(a.id,title,body,link); }catch{}
}
