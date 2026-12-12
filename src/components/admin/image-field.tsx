"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

const PREVIEWABLE = /^(https:\/\/|\/(?!\/))/;

// A link box with an Upload button next to it. Uploading fills the box with the
// new image's address, so both ways end up as the same saved value.
export function ImageField({ label, value, onChange, error, optional, hint, previewClassName }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    optional?: boolean;
    hint?: string;
    previewClassName?: string;
}) {
    const fileInput = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const upload = async (file: File) => {
        // Checked here too: larger requests are cut off by the host before the
        // server can answer with a readable error.
        if (file.size > 4 * 1024 * 1024) {
            setUploadError("Images must be 4 MB or smaller.");
            if (fileInput.current) fileInput.current.value = "";
            return;
        }
        setUploading(true);
        setUploadError(null);
        try {
            const body = new FormData();
            body.set("file", file);
            const response = await fetch("/api/admin/upload", { method: "POST", body });
            const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
            if (!response.ok || !json.url) throw new Error(json.error || "Upload failed.");
            onChange(json.url);
        }
        catch (err) {
            setUploadError(err instanceof Error ? err.message : "Upload failed.");
        }
        finally {
            setUploading(false);
            if (fileInput.current) fileInput.current.value = "";
        }
    };

    const shownError = uploadError ?? error;

    return (
        <div>
            <label className="block">
                <span className="text-sm font-semibold">
                    {label}
                    {optional && <span className="font-normal text-[#A89584]"> (optional)</span>}
                </span>
                <div className="mt-1 flex gap-2">
                    <input
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="https://… or upload"
                        className="min-w-0 flex-1 rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20"
                    />
                    <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInput.current?.click()}
                        className="shrink-0 rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm font-semibold text-[#5A3A2C] hover:bg-[#FAF6EF] disabled:opacity-60"
                    >
                        {uploading ? "Uploading…" : "Upload"}
                    </button>
                </div>
            </label>
            <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file);
                }}
            />
            {shownError ? <span className="mt-1 block text-xs text-red-700">{shownError}</span>
                : <span className="mt-1 block text-xs text-[#7A5A4A]">{hint ?? "Paste a full https:// link, or upload a JPG, PNG, WebP or GIF up to 4 MB."}</span>}
            {value && PREVIEWABLE.test(value) && (
                // A plain <img> so any host previews; the public site uses next/image.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={value} alt="" className={cn("mt-2 h-40 w-full max-w-md rounded-lg border border-[#EADFCF] object-cover", previewClassName)} />
            )}
        </div>
    );
}
