import { useLocation } from "react-router-dom"
import { ArchiveFolders } from "@/components/archive-folders"
import { Section } from "@/components/section"
import { archives, projects } from "@/content/generated"

const publicArchives = archives.filter(item => !item.unlisted)

export function ArchivesSection() {
  const location = useLocation()
  return (
    <Section id="archives" label="Archives" className="archives-section">
      <h2 className="archives-intro">The <b>archives</b></h2>
      <ArchiveFolders key={location.key} items={publicArchives} projects={projects} />
    </Section>
  )
}
