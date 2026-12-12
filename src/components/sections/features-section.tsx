import { ScrollingFeatureShowcase } from "@/components/ui/interactive-scrolling-story-component";
import type { FeaturesContent } from "@/lib/cms/sections";
export function FeaturesSection({ content }: { content: FeaturesContent }) {
    return (<section id="features" className="w-full">
      <ScrollingFeatureShowcase content={content} />
    </section>);
}
