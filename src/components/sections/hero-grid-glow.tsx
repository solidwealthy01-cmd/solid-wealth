"use client";
import { useEffect, useRef } from "react";

// A grid drawn across the whole hero but masked to a circle around the mouse,
// so it shows only near the cursor. Mouse only: touch and pen never show it.
export function HeroGridGlow() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const layer = ref.current;
        const host = layer?.parentElement;
        if (!layer || !host) return;
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

        let frame = 0;
        let clientX = 0;
        let clientY = 0;
        let active = false;

        // Position is relative to the hero, read at paint time so scrolling
        // under a still mouse keeps the circle under the cursor.
        const apply = () => {
            frame = 0;
            const rect = host.getBoundingClientRect();
            layer.style.setProperty("--mx", `${clientX - rect.left}px`);
            layer.style.setProperty("--my", `${clientY - rect.top}px`);
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(apply);
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            clientX = event.clientX;
            clientY = event.clientY;
            if (!active) {
                active = true;
                layer.dataset.active = "";
            }
            schedule();
        };
        const onLeave = () => {
            active = false;
            delete layer.dataset.active;
        };
        const onScroll = () => {
            if (active) schedule();
        };

        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            host.removeEventListener("pointermove", onMove);
            host.removeEventListener("pointerleave", onLeave);
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    return <div ref={ref} aria-hidden="true" className="sw-hero-grid"/>;
}
