// Images uploaded in the admin panel.
//
// Stored in the Vercel Blob store when one is connected (see store.ts), else
// under .data/uploads (outside public/, because files added to public/ after a
// build are not served in production). Either way they are served by
// app/media/[file], so image URLs do not depend on where they are kept.
// Names are random, so a URL never changes meaning and can be cached forever.

import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { blobAccess, usesBlobStorage } from "@/lib/cms/store";

// Resolved at call time, and marked for the build's file tracer to skip: the
// folder holds runtime data, not code the server needs to ship with.
function defaultUploadDir(): string {
    return path.join(process.cwd(), ".data", "uploads");
}

function uploadPath(name: string): string {
    const customDir = process.env.CMS_UPLOAD_DIR;
    return customDir ? path.join(/*turbopackIgnore: true*/ customDir, name) : path.join(defaultUploadDir(), name);
}

// Under the 4.5 MB request limit of Vercel functions.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// Raster formats only. SVG is refused: it can carry script, and these files are
// served from the site's own origin.
const TYPES = {
    jpg: { mime: "image/jpeg", matches: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    png: { mime: "image/png", matches: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
    gif: { mime: "image/gif", matches: (b: Buffer) => b.subarray(0, 6).toString("ascii") === "GIF87a" || b.subarray(0, 6).toString("ascii") === "GIF89a" },
    webp: { mime: "image/webp", matches: (b: Buffer) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
} as const;

type Extension = keyof typeof TYPES;

const FILE_NAME = /^[a-f0-9]{32}\.(jpg|png|gif|webp)$/;

export class UploadRejectedError extends Error {}

// The type is read from the file's first bytes, not from its name or the
// browser's claim, so a renamed file cannot slip through as an image.
function detectType(bytes: Buffer): Extension | null {
    for (const [ext, type] of Object.entries(TYPES) as [Extension, (typeof TYPES)[Extension]][]) {
        if (type.matches(bytes)) return ext;
    }
    return null;
}

// Returns the public URL of the saved image.
export async function saveUpload(file: File): Promise<string> {
    if (file.size === 0) throw new UploadRejectedError("The file is empty.");
    if (file.size > MAX_UPLOAD_BYTES) throw new UploadRejectedError("Images must be 4 MB or smaller.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = detectType(bytes);
    if (!ext) throw new UploadRejectedError("Only JPG, PNG, WebP and GIF images can be uploaded.");

    const name = `${randomBytes(16).toString("hex")}.${ext}`;
    if (usesBlobStorage()) {
        await put(`media/${name}`, bytes, {
            access: blobAccess(),
            contentType: TYPES[ext].mime,
            addRandomSuffix: false,
            allowOverwrite: false,
        });
        return `/media/${name}`;
    }
    await fs.mkdir(process.env.CMS_UPLOAD_DIR || defaultUploadDir(), { recursive: true });
    await fs.writeFile(uploadPath(name), bytes, { flag: "wx" });
    return `/media/${name}`;
}

export async function readUpload(name: string): Promise<{ bytes: Buffer; mime: string } | null> {
    if (!FILE_NAME.test(name)) return null;
    const ext = name.slice(name.lastIndexOf(".") + 1) as Extension;
    try {
        if (usesBlobStorage()) {
            const result = await get(`media/${name}`, { access: blobAccess() });
            if (!result || result.statusCode !== 200) return null;
            return { bytes: Buffer.from(await new Response(result.stream).arrayBuffer()), mime: TYPES[ext].mime };
        }
        return { bytes: await fs.readFile(uploadPath(name)), mime: TYPES[ext].mime };
    }
    catch {
        return null;
    }
}
