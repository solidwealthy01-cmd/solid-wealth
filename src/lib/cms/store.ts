// File-backed storage for admin-edited content.
//
// Everything the admin panel saves goes through this module, so moving to a
// database later means rewriting these two functions and nothing else. Files
// live next to the AI blog batches in .data/ (gitignored): back that folder up,
// it is the only copy of what was edited in the panel.

import { promises as fs } from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.CMS_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "cms");

function fileFor(name: string): string {
    // Names are fixed strings chosen in code, never user input, but a stray
    // slash would still escape the folder, so refuse it outright.
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Invalid store name: ${name}`);
    return path.join(DATA_DIR, `${name}.json`);
}

// Returns null when nothing has been saved yet (or the file is unreadable), so
// callers fall back to the site's built-in defaults.
export async function readStore<T>(name: string): Promise<T | null> {
    try {
        const raw = await fs.readFile(fileFor(name), "utf8");
        return JSON.parse(raw) as T;
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
            console.error(`[cms] could not read ${name}, using defaults:`, error);
        }
        return null;
    }
}

// Written to a temp file and renamed into place, so a crash mid-write leaves
// the previous version intact instead of a half-written JSON file.
export async function writeStore<T>(name: string, data: T): Promise<void> {
    const target = fileFor(name);
    const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(temp, target);
}

// Saves are read-modify-write on one file, so they are queued one after another
// per file instead of two overlapping saves each writing back a list that is
// missing the other's change.
const queues = new Map<string, Promise<unknown>>();
export function withStoreLock<T>(name: string, task: () => Promise<T>): Promise<T> {
    const run = (queues.get(name) ?? Promise.resolve()).then(task, task);
    queues.set(name, run.catch(() => {}));
    return run;
}
