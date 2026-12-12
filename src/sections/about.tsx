import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Section } from "@/components/section"
import { archives, site } from "@/content/generated"
import { archiveEntryPath } from "@/lib/archive-utils"

const photos = [
  {
    slug: "spent-year-recording-everything-school-2022-23",
    image: "/media/polaroid-camera.webp",
    alt: "Hadi checking a shot on his camera in a crowded hall",
    caption: "paparazzi",
  },
  {
    slug: "we-spent-week-exploring-tanzania",
    image: "/media/tanzania-sunset.jpg",
    alt: "Sunset through the trees by the water in Tanzania",
    caption: "a week in Tanzania",
  },
]

export function AboutSection() {
  return (
    <Section id="about" label="About" className="about-me">
      <div>
        <h2>About <b>me</b></h2>
        {site.bio.split(/\n+/).filter(Boolean).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <Link to="/experiences#sync-labs" className="text-link">
          The whole sync. labs story <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="photo-pair">
        {photos.map(photo => {
          const entry = archives.find(item => item.slug === photo.slug && !item.unlisted)
          return entry && (
            <Link key={entry.slug} to={archiveEntryPath(entry)} aria-label={entry.title}>
              <img src={photo.image} alt={photo.alt} loading="lazy" />
              <span>{photo.caption} <ArrowUpRight size={16} aria-hidden="true" /></span>
            </Link>
          )
        })}
      </div>
    </Section>
  )
}
