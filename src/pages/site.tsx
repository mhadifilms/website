import { Opening } from "@/components/opening"
import { PillNav } from "@/components/pill-nav"
import { SeoMetadata } from "@/components/seo-metadata"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useSectionRouter } from "@/hooks/use-section-router"
import { ArchivesSection } from "@/sections/archives"
import { ExperiencesSection } from "@/sections/experiences"
import { WorkSection } from "@/sections/work"
import { WritingSection } from "@/sections/writing"

export default function SitePage() {
  const activeId = useSectionRouter()
  return (
    <div className="portfolio">
      <SeoMetadata activeId={activeId} />
      <SiteHeader />
      <main id="content">
        <Opening />
        <WorkSection />
        <WritingSection />
        <ExperiencesSection />
        <ArchivesSection />
      </main>
      <SiteFooter />
      <PillNav activeId={activeId} />
    </div>
  )
}
