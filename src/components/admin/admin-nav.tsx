"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

// `group` starts a new labelled group at that link.
const LINKS: { href: string; label: string; group?: string }[] = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/content", label: "Hero", group: "Homepage" },
    { href: "/admin/content/features", label: "Features" },
    { href: "/admin/content/reviews", label: "Reviews" },
    { href: "/admin/content/contact", label: "Contact" },
    { href: "/admin/content/navigation", label: "Navigation & footer", group: "Every page" },
    { href: "/admin/blog", label: "Blog posts", group: "Blog" },
    { href: "/admin/news", label: "News" },
];

export function AdminNav() {
    const pathname = usePathname();
    return (
        <nav className="flex flex-col gap-1">
            {LINKS.map((link) => {
                // Exact match for pages whose sub-pages are listed separately.
                const exact = link.href === "/admin" || link.href === "/admin/content";
                const active = exact ? pathname === link.href : pathname.startsWith(link.href);
                return (
                    <Fragment key={link.href}>
                        {link.group && (
                            <p className="mt-3 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#A89584]">{link.group}</p>
                        )}
                        <Link
                            href={link.href}
                            className={cn(
                                "rounded-lg px-3 py-2 text-sm font-semibold transition",
                                active ? "bg-[#EE6A1A] text-white" : "text-[#5A3A2C] hover:bg-[#F1E7DA]",
                            )}
                        >
                            {link.label}
                        </Link>
                    </Fragment>
                );
            })}
        </nav>
    );
}
