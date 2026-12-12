import { useRef, useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import { Section } from "@/components/section"
import { SocialLinks } from "@/components/social-links"
import { site } from "@/content/generated"
import type { PolaroidImage } from "@/content/types"

function PhotoStack({ photos }: { photos: PolaroidImage[] }) {
  const [index, setIndex] = useState(0)
  const touchStart = useRef<number | null>(null)
  const hasMore = photos.length > 1 && !import.meta.env.SSR
  const flip = (direction: number) => setIndex(current => (current + photos.length + direction) % photos.length)
  const front = photos[index]

  return (
    <div className="photo-stack" role="group" aria-label="Behind the scenes">
      <button
        className="photo-deck"
        type="button"
        disabled={!hasMore}
        aria-label={hasMore ? "Next photo" : front.alt}
        onClick={() => flip(1)}
        onKeyDown={event => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
          event.preventDefault()
          flip(event.key === "ArrowLeft" ? -1 : 1)
        }}
        onTouchStart={event => { touchStart.current = event.touches.length === 1 ? event.touches[0].clientX : null }}
        onTouchCancel={() => { touchStart.current = null }}
        onTouchEnd={event => {
          if (touchStart.current === null) return
          const delta = event.changedTouches[0].clientX - touchStart.current
          touchStart.current = null
          if (Math.abs(delta) > 40) flip(delta > 0 ? -1 : 1)
        }}
      >
        {photos.map((photo, i) => {
          const depth = (i - index + photos.length) % photos.length
          return (
            <span className="photo-print" key={photo.src} data-depth={depth} aria-hidden="true">
              <img src={photo.src} alt="" width="752" height="1016" fetchPriority={i === 0 ? "high" : "low"} draggable={false} />
              <span>{photo.caption}</span>
            </span>
          )
        })}
        {hasMore && (
          <span className="photo-hint" aria-hidden="true">
            <svg viewBox="0 0 109 59" fill="none">
              <path d="M104 54C98 21 76 9 61 13C44 17 46 37 61 32C74 28 58 0 6 14M19 3Q12 10 5 14L20 22" />
            </svg>
            flip through
          </span>
        )}
      </button>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {index + 1} of {photos.length}. {front.alt}. {front.caption}
      </span>
    </div>
  )
}

export function HomeSection() {
  return (
    <Section id="home" label="Home" className="intro">
      <div className="intro-copy">
        <p className="intro-name">{site.name}</p>
        <h1>Hey, I’m <span>Hadi.<svg viewBox="0 0 264 25" fill="none" aria-hidden="true">
          <path d="M3 18C57 5 170 -1 260 9C214 5 112 9 54 21" />
        </svg></span></h1>
        <p className="intro-lead">
          I’m a {site.role} in the Bay Area. I shoot documentaries and build tools for the parts of editing I got tired of doing by hand.
        </p>
        <p className="intro-current">
          Currently Chief of Staff at <Link to="/experiences#sync-labs">sync. labs</Link>.
        </p>
        <div className="intro-contact">
          <a href={`mailto:${site.email}`} className="email-link">
            Get in touch <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
          </a>
          <SocialLinks compact />
        </div>
      </div>
      {site.polaroids?.length ? <PhotoStack photos={site.polaroids} /> : null}
    </Section>
  )
}
