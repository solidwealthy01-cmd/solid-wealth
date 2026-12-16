// Storage for admin-edited content.
//
// Two backends, chosen by the environment:
// - Vercel Blob, when BLOB_READ_WRITE_TOKEN is set (connect a Blob store to the
//   Vercel project). Needed on Vercel and other serverless hosts, whose servers
//   cannot keep files.
// - JSON files in .data/cms (gitignored) otherwise, for local development and
//   self-hosted servers with a disk. Back that folder up: it is the only copy.

import { AsyncLocalStorage } from "node:async_hooks";
import { promises as fs } from "node:fs";
import path from "node:path";
import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from "@vercel/blob";

const DATA_DIR = process.env.CMS_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "cms");

export function usesBlobStorage(): boolean {
    return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

// The Blob store must be created as private: only private reads can skip the
// CDN cache, and a save has to start from the latest version.
export function blobAccess(): "private" {
    return "private";
}

// Shown in the admin panel when a save fails.
export function saveFailedMessage(): string {
    if (process.env.VERCEL && !usesBlobStorage()) {
        return "Could not save: no storage is connected. In Vercel, add a Blob store to this project, then redeploy.";
    }
    return usesBlobStorage()
        ? "Could not save to the Blob store. Try again in a moment."
        : "Could not save. Check that the server can write to its data folder.";
}

function checkName(name: string): void {
    // Names are fixed strings chosen in code, never user input, but a stray
    // slash would still escape the folder, so refuse it outright.
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Invalid store name: ${name}`);
}

const fileFor = (name: string) => path.join(DATA_DIR, `${name}.json`);
const blobFor = (name: string) => `cms/${name}.json`;

// Inside withStoreLock, the version of each store as it was read, so the write
// can be refused if another server instance saved in between (null: nothing
// was saved yet). Outside a lock this is undefined.
const versions = new AsyncLocalStorage<Map<string, string | null>>();

class StoreConflictError extends Error {}

// Returns null when nothing has been saved yet, so callers fall back to the
// site's built-in defaults. Outside a save, an unreadable store also gives
// null (the page shows defaults rather than an error); inside a save it throws,
// so a failed read can never be written back as "no content".
async function currentVersion(name: string): Promise<string | null> {
    try {
        return (await head(blobFor(name))).etag;
    }
    catch (error) {
        if (error instanceof BlobNotFoundError) return null;
        throw error;
    }
}

export async function readStore<T>(name: string): Promise<T | null> {
    checkName(name);
    const seen = versions.getStore();
    try {
        if (usesBlobStorage()) {
            // In a save, the version comes from the Blob API, not the download:
            // the CDN can label the file with its own ETag (W/"..." when it
            // compresses it), which the write's version check never matches.
            // Asked before the download, so a save landing in between makes the
            // write fail and the save re-run, never the reverse.
            if (seen) seen.set(name, await currentVersion(name));
            const result = await get(blobFor(name), { access: blobAccess(), useCache: false });
            if (!result || result.statusCode !== 200) return null;
            return JSON.parse(await new Response(result.stream).text()) as T;
        }
        const raw = await fs.readFile(fileFor(name), "utf8");
        return JSON.parse(raw) as T;
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        if (seen) throw error;
        console.error(`[cms] could not read ${name}, using defaults:`, error);
        return null;
    }
}

export async function writeStore<T>(name: string, data: T): Promise<void> {
    checkName(name);
    const json = JSON.stringify(data, null, 2);
    if (usesBlobStorage()) {
        const version = versions.getStore()?.get(name);
        try {
            await put(blobFor(name), json, {
                access: blobAccess(),
                contentType: "application/json",
                addRandomSuffix: false,
                // Only replace the version that was read; create only if none was.
                allowOverwrite: version !== null,
                ...(version ? { ifMatch: version } : {}),
            });
        }
        catch (error) {
            // Another instance saved first (or created the store): re-run the save
            // on top of its version.
            if (error instanceof BlobPreconditionFailedError || version === null) {
                throw new StoreConflictError(`Store ${name} changed during the save`, { cause: error });
            }
            throw error;
        }
        return;
    }
    // Written to a temp file and renamed into place, so a crash mid-write leaves
    // the previous version intact instead of a half-written JSON file.
    const target = fileFor(name);
    const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(temp, json, "utf8");
    await fs.rename(temp, target);
}

// Saves are read-modify-write. Within one server they are queued per store;
// across servers (serverless) a write is refused if the store changed since it
// was read, and the whole save runs again on the newer version.
async function runWithRetries<T>(task: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
        try {
            return await versions.run(new Map(), task);
        }
        catch (error) {
            if (!(error instanceof StoreConflictError)) throw error;
            if (attempt >= 4) throw error.cause ?? error;
        }
    }
}

const queues = new Map<string, Promise<unknown>>();
export function withStoreLock<T>(name: string, task: () => Promise<T>): Promise<T> {
    const run = (queues.get(name) ?? Promise.resolve()).then(
        () => runWithRetries(task),
        () => runWithRetries(task),
    );
    queues.set(name, run.catch(() => {}));
    return run;
}
