import { FeaturesEditor } from "@/components/admin/section-editors";
import { getSiteContent } from "@/lib/cms/site-content";

export default async function AdminFeaturesPage() {
    const content = await getSiteContent();
    return (
        <div className="max-w-5xl">
            <h1 className="text-2xl font-extrabold">Features</h1>
            <p className="mt-1 text-sm text-[#7A5A4A]">The scrolling feature slides under the hero on the homepage.</p>
            <FeaturesEditor content={content.features} />
        </div>
    );
}
