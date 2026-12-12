import { HeroForm } from "@/components/admin/hero-form";
import { getSiteContent } from "@/lib/cms/site-content";

export default async function AdminContentPage() {
    const { hero } = await getSiteContent();
    return (
        <div className="max-w-3xl">
            <h1 className="text-2xl font-extrabold">Homepage hero</h1>
            <p className="mt-1 text-sm text-[#7A5A4A]">The first screen visitors see on the homepage.</p>
            <HeroForm hero={hero} />
        </div>
    );
}
