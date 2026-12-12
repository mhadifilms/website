import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Section } from "@/components/section"
import { archives, site } from "@/content/generated"
import { archiveEntryPath } from "@/lib/archive-utils"

const photos = [
  { slug: "streets-of-new-york", image: "/media/new-york.jpg", alt: "A food cart in New York at night" },
  { slug: "sync-switzerland", image: "/media/switzerland.jpg", alt: "Climbing in the snow by the Matterhorn" },
]

export function AboutSection() {
  return (
    <Section id="about" label="About" className="about-me">
      <div>
        <h2>About me</h2>
        {site.bio.split(/\n+/).filter(Boolean).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <Link to="/archives/miscellaneous" className="text-link">
          Journey Tellers <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="photo-pair">
        {photos.map(photo => {
          const entry = archives.find(item => item.slug === photo.slug && !item.unlisted)
          return entry && (
            <Link key={entry.slug} to={archiveEntryPath(entry)} aria-label={entry.title}>
              <img src={photo.image} alt={photo.alt} loading="lazy" width={620} height={420} />
            </Link>
          )
        })}
        <Link to="/archives/photography" className="text-link">
          Photography <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </Section>
  )
}
