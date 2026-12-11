"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";

// Marks the clicked link while the next news page loads. The pill and the
// news grid style themselves from it with `has-[[data-news-pending]]`, so no
// shared state is needed.
function PendingMarker() {
    const { pending } = useLinkStatus();
    return <span aria-hidden data-news-pending={pending ? "" : undefined} className="hidden" />;
}

export function NewsNavLink({ children, ...props }: ComponentProps<typeof Link>) {
    return (
        <Link prefetch={false} {...props}>
            <PendingMarker />
            {children}
        </Link>
    );
}
