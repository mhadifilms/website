import { useLocation } from "react-router-dom"
import { Section } from "@/components/section"
import { Timeline } from "@/components/timeline"
import { experiences } from "@/content/generated"

export function ExperiencesSection() {
  const location = useLocation()
  return (
    <Section id="experiences" label="Experiences" className="experience-list">
      <h2>The <b>experiences</b></h2>
      <Timeline key={location.key} items={experiences} />
    </Section>
  )
}
