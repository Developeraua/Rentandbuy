import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req: NextRequest) {
  const token = req.cookies.get("rab_token")?.value;
  let role = "";
  try {
    if (token && process.env.AUTH_SECRET) {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
      role = String(payload.role || "");
    }
  } catch {}
  if (role !== "super_admin") {
    if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.redirect(new URL("/signin", req.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ["/control/:path*", "/dashboard/admin/:path*", "/api/admin/:path*", "/api/bypass-keys/:path*"] };
