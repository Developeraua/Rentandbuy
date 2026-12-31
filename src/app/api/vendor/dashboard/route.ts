import { db } from "@/db";
import { listings, bookingRequests, payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/seed";
import { desc, eq } from "drizzle-orm";
export async function GET(){
  const user=await getCurrentUser();
  if(!user) return Response.json({user:null,listings:[],requests:[],payments:[],settings:{}});
  const [mine,requests,pays,settings]=await Promise.all([
    db.select().from(listings).where(eq(listings.vendorId,user.id)).orderBy(desc(listings.id)),
    db.select().from(bookingRequests).orderBy(desc(bookingRequests.id)).limit(100),
    db.select().from(payments).where(eq(payments.userId,user.id)).orderBy(desc(payments.id)).limit(100),
    getSettings(),
  ]);
  return Response.json({user,listings:mine,requests,payments:pays,settings});
}
