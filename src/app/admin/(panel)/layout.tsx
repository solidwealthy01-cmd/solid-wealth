import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { logoutAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/cms/auth";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
    await requireAdmin();

    return (
        <div className="flex min-h-screen flex-col md:flex-row">
            <aside className="flex shrink-0 flex-col gap-6 border-b border-[#EADFCF] bg-white p-5 md:w-60 md:border-b-0 md:border-r">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B4560A]">Solid Wealth</p>
                    <p className="text-lg font-extrabold">Admin</p>
                </div>
                <AdminNav />
                <div className="mt-auto flex flex-col gap-2 text-sm">
                    <Link href="/" target="_blank" className="text-[#5A3A2C] underline-offset-2 hover:underline">
                        View site ↗
                    </Link>
                    <form action={logoutAction}>
                        <button type="submit" className="text-[#5A3A2C] underline-offset-2 hover:underline">Sign out</button>
                    </form>
                </div>
            </aside>
            <div className="min-w-0 flex-1 p-6 md:p-10">{children}</div>
        </div>
    );
}
