import { useEffect } from "react"

import { site } from "@/content/generated"
import { applyPageMeta } from "@/lib/seo"
import { portfolioSections } from "../../shared/portfolio-sections"

const sections = portfolioSections(site.description)

export function SeoMetadata({ activeId }: { activeId: string }) {
  useEffect(() => {
    const meta = sections.find(section => section.id === activeId) ?? sections[0]
    applyPageMeta({
      title: meta.title,
      description: meta.description,
      canonicalPath: meta.canonicalPath ?? meta.path,
    })
  }, [activeId])

  return null
}
