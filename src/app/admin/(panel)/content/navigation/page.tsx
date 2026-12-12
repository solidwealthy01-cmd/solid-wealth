import { NavigationEditor } from "@/components/admin/section-editors";
import { getSiteContent } from "@/lib/cms/site-content";

export default async function AdminNavigationPage() {
    const content = await getSiteContent();
    return (
        <div className="max-w-5xl">
            <h1 className="text-2xl font-extrabold">Navigation &amp; footer</h1>
            <p className="mt-1 text-sm text-[#7A5A4A]">The top menu and the footer, shown on every page.</p>
            <NavigationEditor content={content.navigation} />
        </div>
    );
}
