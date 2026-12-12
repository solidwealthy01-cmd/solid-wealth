"use client";

import { cn } from "@/lib/utils";

// Asks before submitting. The action re-checks the session on the server.
export function DeleteButton({ id, title, action, className }: {
    id: string;
    title: string;
    action: (formData: FormData) => Promise<void>;
    className?: string;
}) {
    return (
        <form
            action={action}
            onSubmit={(e) => {
                if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) e.preventDefault();
            }}
        >
            <input type="hidden" name="id" value={id} />
            <button type="submit" className={cn("text-red-700 hover:underline", className)}>Delete</button>
        </form>
    );
}
