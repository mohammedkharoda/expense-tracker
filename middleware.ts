import { NextResponse, type NextRequest } from "next/server";

import { getAuth, isAuthConfigured } from "@/lib/auth/neon";

export default function middleware(request: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.next();
  }

  return getAuth().middleware({ loginUrl: "/auth/sign-in" })(request);
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
