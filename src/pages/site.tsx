import { SeoMetadata } from "@/components/seo-metadata"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Stage } from "@/components/stage"
import { AboutSection } from "@/sections/about"
import { ArchivesSection } from "@/sections/archives"
import { ExperiencesSection } from "@/sections/experiences"
import { HomeSection } from "@/sections/home"
import { WorkSection, WritingPicks } from "@/sections/work"
import { useSectionRouter } from "@/hooks/use-section-router"

export default function SitePage() {
  const activeId = useSectionRouter()
  return (
    <div className="portfolio">
      <SeoMetadata activeId={activeId} />
      <SiteHeader activeId={activeId} />
      <main id="content">
        <Stage>{stage => <>
          <HomeSection stage={stage} />
          <WorkSection stage={stage} />
        </>}</Stage>
        <div className="portfolio-width">
          <WritingPicks />
          <AboutSection />
          <ExperiencesSection />
          <ArchivesSection />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
