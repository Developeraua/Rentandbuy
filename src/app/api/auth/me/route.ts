import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { cleanUser } from "@/lib/helpers";
export const dynamic = "force-dynamic";
export async function GET() {
  await ensureSeed();
  const user = await getCurrentUser();
  return Response.json({ user: user ? cleanUser(user) : null });
}
