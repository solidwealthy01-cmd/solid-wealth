import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { adminConfigError, isAdmin } from "@/lib/cms/auth";

export default async function AdminLoginPage() {
    if (await isAdmin()) redirect("/admin");
    const configError = adminConfigError();

    return (
        <div className="grid min-h-screen place-items-center px-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#EADFCF] bg-white p-8 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B4560A]">Solid Wealth</p>
                <h1 className="mt-1 text-2xl font-extrabold">Admin sign in</h1>
                {configError ? (
                    <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        <p className="font-semibold">Admin login is not set up yet.</p>
                        <p className="mt-1">{configError}</p>
                        <p className="mt-2">Add both values to <code>.env.local</code> and restart the server.</p>
                    </div>
                ) : (
                    <LoginForm />
                )}
            </div>
        </div>
    );
}
