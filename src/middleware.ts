export { auth as middleware } from "next-auth/middleware";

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


