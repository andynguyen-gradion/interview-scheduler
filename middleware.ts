import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export default function middleware(_req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/settings/:path*",
    "/api/calendar/:path*",
    "/api/integrations/google/:path*",
    "/api/booking-links",
    "/api/admin/:path*",
    "/dashboard",
  ],
};


