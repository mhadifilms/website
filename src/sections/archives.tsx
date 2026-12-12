import { useRef } from "react"
import { useInView } from "framer-motion"
import { useLocation } from "react-router-dom"
import { ArchiveFolders } from "@/components/archive-folders"
import { Section } from "@/components/section"
import { projects } from "@/content/generated"
import { useNativeArchives } from "@/cms/use-native-archives"

export function ArchivesSection() {
  const location = useLocation()
  const section = useRef<HTMLElement>(null)
  // The publishing manifest includes every article body. Only fetch it for
  // a direct archive visit or when the folders are approaching the viewport.
  const nearby = useInView(section, { once: true, margin: "800px" })
  const archives = useNativeArchives(nearby || location.pathname.startsWith("/archives"))
  return (
    <Section ref={section} id="archives" label="Archives" className="archives-section">
      <h2 className="archives-intro">The <b>Archives</b></h2>
      <ArchiveFolders key={location.key} items={archives} projects={projects} />
    </Section>
  )
}
