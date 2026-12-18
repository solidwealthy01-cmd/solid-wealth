"use server";

import { redirect } from "next/navigation";
import { logIn, logOut } from "@/lib/cms/auth";

export type FormState = {
    status: "idle" | "success" | "error";
    message?: string;
    fieldErrors?: Record<string, string>;
};

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
    const result = await logIn(String(formData.get("password") ?? ""));
    if (!result.ok) return { status: "error", message: result.error };
    redirect("/admin");
}

export async function logoutAction(): Promise<void> {
    await logOut();
    redirect("/admin/login");
}
