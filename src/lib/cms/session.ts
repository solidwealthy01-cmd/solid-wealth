// Signed admin session tokens. Pure Web Crypto with no Next.js imports, so the
// same code verifies the cookie in proxy.ts and in server actions.
//
// Token format: "<expiry ms>.<base64url HMAC-SHA256 of 'admin:<expiry ms>'>".
// There is no server-side session list: logging out clears the cookie, and
// changing ADMIN_SESSION_SECRET signs every existing session out at once.

export const SESSION_COOKIE = "sw_admin";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const encoder = new TextEncoder();

export function sessionSecret(): string | null {
    const secret = process.env.ADMIN_SESSION_SECRET ?? "";
    // A short secret can be brute-forced offline from a single cookie.
    return secret.length >= 32 ? secret : null;
}

function toBase64Url(bytes: ArrayBuffer): string {
    let binary = "";
    for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(value: string, secret: string): Promise<string> {
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

function constantTimeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

export async function createSessionToken(): Promise<string> {
    const secret = sessionSecret();
    if (!secret) throw new Error("ADMIN_SESSION_SECRET is missing or shorter than 32 characters");
    const expires = Date.now() + SESSION_TTL_SECONDS * 1000;
    return `${expires}.${await sign(`admin:${expires}`, secret)}`;
}

export async function isValidSessionToken(token: string | undefined | null): Promise<boolean> {
    const secret = sessionSecret();
    if (!secret || !token) return false;
    const dot = token.indexOf(".");
    if (dot <= 0) return false;
    const expiresText = token.slice(0, dot);
    const expires = Number(expiresText);
    if (!Number.isFinite(expires) || expires < Date.now()) return false;
    return constantTimeEqual(token.slice(dot + 1), await sign(`admin:${expiresText}`, secret));
}
