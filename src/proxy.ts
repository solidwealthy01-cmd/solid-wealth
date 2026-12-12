import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, isValidSessionToken } from "@/lib/cms/session";

// Sends signed-out visitors on /admin/* to the login page. This is only a
// convenience redirect; pages and server actions check the session themselves.
export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (pathname === "/admin/login") return NextResponse.next();

    if (!(await isValidSessionToken(request.cookies.get(SESSION_COOKIE)?.value))) {
        return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
}

export const config = {
    matcher: ["/admin", "/admin/:path*"],
};
