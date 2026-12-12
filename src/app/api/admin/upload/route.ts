import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/cms/auth";
import { saveFailedMessage } from "@/lib/cms/store";
import { UploadRejectedError, saveUpload } from "@/lib/cms/uploads";

// "null" and other unparseable origins never match a host.
function originHost(origin: string): string | null {
    try {
        return new URL(origin).host;
    }
    catch {
        return null;
    }
}

// POST /api/admin/upload: one image file in the "file" field, admin only.
// A route handler rather than a server action because server actions cap the
// request body at 1 MB by default and images are often bigger.
export async function POST(request: NextRequest) {
    // Server actions check the origin themselves; a route handler has to. The
    // session cookie is SameSite=Lax, so this is a second line of defence.
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (origin && originHost(origin) !== host) {
        return NextResponse.json({ error: "Cross-site upload refused." }, { status: 403 });
    }
    if (!(await isAdmin())) {
        return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
    }

    let file: FormDataEntryValue | null;
    try {
        file = (await request.formData()).get("file");
    }
    catch {
        return NextResponse.json({ error: "The upload could not be read." }, { status: 400 });
    }
    if (!(file instanceof File)) {
        return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    }

    try {
        return NextResponse.json({ url: await saveUpload(file) });
    }
    catch (error) {
        if (error instanceof UploadRejectedError) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }
        console.error("[admin] upload failed:", error);
        return NextResponse.json({ error: saveFailedMessage().replace("Could not save", "Could not save the image") }, { status: 500 });
    }
}
