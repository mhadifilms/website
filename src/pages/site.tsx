import { SeoMetadata } from "@/components/seo-metadata"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { AboutSection } from "@/sections/about"
import { ArchivesSection } from "@/sections/archives"
import { ExperiencesSection } from "@/sections/experiences"
import { HomeSection } from "@/sections/home"
import { WorkSection } from "@/sections/work"
import { useSectionRouter } from "@/hooks/use-section-router"

export default function SitePage() {
  const activeId = useSectionRouter()
  return (
    <div className="portfolio">
      <SeoMetadata activeId={activeId} />
      <SiteHeader activeId={activeId} />
      <main id="content" className="portfolio-width">
        <HomeSection />
        <WorkSection />
        <AboutSection />
        <ExperiencesSection />
        <ArchivesSection />
      </main>
      <SiteFooter />
    </div>
  )
}
