import { ContactEditor } from "@/components/admin/section-editors";
import { getSiteContent } from "@/lib/cms/site-content";

export default async function AdminContactPage() {
    const content = await getSiteContent();
    return (
        <div className="max-w-5xl">
            <h1 className="text-2xl font-extrabold">Contact</h1>
            <p className="mt-1 text-sm text-[#7A5A4A]">The contact form section on the homepage. The form fields themselves stay as they are.</p>
            <ContactEditor content={content.contact} />
        </div>
    );
}
