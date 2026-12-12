import { readUpload } from "@/lib/cms/uploads";

// GET /media/<random>.<ext>: images uploaded in the admin panel. File names are
// random and never reused, so browsers and CDNs may keep them for a year.
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
    const { file } = await params;
    const upload = await readUpload(file);
    if (!upload) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(upload.bytes), {
        headers: {
            "Content-Type": upload.mime,
            "Content-Length": String(upload.bytes.length),
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    });
}
