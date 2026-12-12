"use client";

import { useActionState } from "react";
import { type FormState, loginAction } from "@/app/admin/actions";

const initial: FormState = { status: "idle" };

export function LoginForm() {
    const [state, action, pending] = useActionState(loginAction, initial);
    return (
        <form action={action} className="mt-6 space-y-4">
            <label className="block">
                <span className="text-sm font-semibold">Password</span>
                <input
                    name="password"
                    type="password"
                    required
                    autoFocus
                    autoComplete="current-password"
                    className="mt-1 w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20"
                />
            </label>
            {state.status === "error" && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
            <button
                type="submit"
                disabled={pending}
                className="w-full rounded-lg bg-[#EE6A1A] px-4 py-2.5 font-bold text-white transition hover:bg-[#D45A10] disabled:opacity-60"
            >
                {pending ? "Signing in…" : "Sign in"}
            </button>
        </form>
    );
}
