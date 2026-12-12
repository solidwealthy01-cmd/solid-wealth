// Admin authentication for server components and server actions.
//
// proxy.ts only redirects visitors without a cookie; it is not the security
// boundary. Every admin page and every server action calls requireAdmin(),
// because server actions can be POSTed to directly without going through a page.

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken, isValidSessionToken, sessionSecret } from "@/lib/cms/session";

export function adminConfigError(): string | null {
    if ((process.env.ADMIN_PASSWORD ?? "").length < 12) {
        return "ADMIN_PASSWORD is not set (or is shorter than 12 characters) in the server environment.";
    }
    if (!sessionSecret()) {
        return "ADMIN_SESSION_SECRET is not set (or is shorter than 32 characters) in the server environment.";
    }
    return null;
}

export async function isAdmin(): Promise<boolean> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return isValidSessionToken(token);
}

// For pages: send the visitor to the login screen. For actions: same thing,
// which also stops the action before it touches any data.
export async function requireAdmin(): Promise<void> {
    if (!(await isAdmin())) redirect("/admin/login");
}

// Both sides are hashed first so the comparison is constant-time regardless of
// how long the typed password is.
function passwordMatches(candidate: string): boolean {
    const expected = process.env.ADMIN_PASSWORD ?? "";
    const secret = sessionSecret() ?? "";
    const a = createHmac("sha256", secret).update(candidate).digest();
    const b = createHmac("sha256", secret).update(expected).digest();
    return timingSafeEqual(a, b);
}

// Simple in-memory brute-force brake: 5 failed attempts per IP per 15 minutes.
// Per server process only, which is enough to make guessing impractical.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map<string, { count: number; since: number }>();

async function clientKey(): Promise<string> {
    const h = await headers();
    return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function logIn(password: string): Promise<LoginResult> {
    const configError = adminConfigError();
    if (configError) return { ok: false, error: configError };

    const key = await clientKey();
    const now = Date.now();
    const record = failures.get(key);
    if (record && now - record.since < WINDOW_MS && record.count >= MAX_FAILURES) {
        return { ok: false, error: "Too many failed attempts. Try again in 15 minutes." };
    }

    if (!passwordMatches(password)) {
        const fresh = !record || now - record.since >= WINDOW_MS;
        failures.set(key, { count: fresh ? 1 : record.count + 1, since: fresh ? now : record.since });
        // A short pause makes scripted guessing slower without bothering a person.
        await new Promise((resolve) => setTimeout(resolve, 600));
        return { ok: false, error: "Incorrect password." };
    }

    failures.delete(key);
    (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_TTL_SECONDS,
    });
    return { ok: true };
}

export async function logOut(): Promise<void> {
    (await cookies()).delete(SESSION_COOKIE);
}
