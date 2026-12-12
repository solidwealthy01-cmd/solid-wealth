import { ReviewsEditor } from "@/components/admin/section-editors";
import { getSiteContent } from "@/lib/cms/site-content";

export default async function AdminReviewsPage() {
    const content = await getSiteContent();
    return (
        <div className="max-w-5xl">
            <h1 className="text-2xl font-extrabold">Reviews</h1>
            <p className="mt-1 text-sm text-[#7A5A4A]">The three review cards on the homepage.</p>
            <ReviewsEditor content={content.reviews} />
        </div>
    );
}
