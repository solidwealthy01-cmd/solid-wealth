"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// The admin panel has its own shell, so the public navbar, footer and chatbot
// are left out there.
export function HideOnAdmin({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    if (pathname === "/admin" || pathname?.startsWith("/admin/")) return null;
    return <>{children}</>;
}
