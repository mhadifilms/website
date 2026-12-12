import { useRef, useState } from "react"
import type { CSSProperties } from "react"
import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import { Section } from "@/components/section"
import { SocialLinks } from "@/components/social-links"
import { site } from "@/content/generated"
import type { PolaroidImage } from "@/content/types"

const TILTS = [-5, 3, -2, 5, -3]

// One photo plays on the Macintosh. The rest hang from the string as prints,
// and take their turn on the screen as you flip through.
function PhotoStack({ photos }: { photos: PolaroidImage[] }) {
  const [index, setIndex] = useState(0)
  const touchStart = useRef<number | null>(null)
  const hasMore = photos.length > 1 && !import.meta.env.SSR
  const flip = (direction: number) => setIndex(current => (current + photos.length + direction) % photos.length)
  const front = photos[index]
  const slots = Math.max(photos.length - 1, 1)
  const depthOf = (i: number) => (i - index + photos.length) % photos.length

  return (
    <div className="photo-stack" role="group" aria-label="Hadi’s photos">
      <div className="photo-stage" style={{ "--slots": slots } as CSSProperties}>
        <svg className="photo-string" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
          <path d="M1 1.5Q50 9 99 1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        {photos.map((photo, i) => {
          const depth = depthOf(i)
          const slot = depth - 1
          // Prints nearer the middle of the string hang lower, where it sags.
          const across = 0.105 + (slots > 1 ? slot / (slots - 1) : 0.5) * 0.79
          const style = {
            "--slot": slot,
            "--sag": (4 * across * (1 - across)).toFixed(3),
            "--tilt": `${TILTS[i % TILTS.length]}deg`,
          } as CSSProperties
          return (
            <span className="photo-print" key={photo.src} data-depth={depth} style={style} aria-hidden="true">
              <img src={photo.src} alt="" loading="lazy" draggable={false} />
              <span>{photo.caption}</span>
            </span>
          )
        })}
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
          <img className="mac" src="/media/figma-macintosh.svg" alt="" width="523" height="511" draggable={false} />
          <span className="mac-screen" aria-hidden="true">
            {photos.map((photo, i) => (
              <img key={photo.src} src={photo.src} alt="" data-depth={depthOf(i)}
                fetchPriority={i === 0 ? "high" : "low"} draggable={false} />
            ))}
          </span>
        </button>
        <span className="photo-caption" aria-hidden="true">{front.caption}</span>
        {hasMore && (
          <span className="photo-hint" aria-hidden="true">
            <svg viewBox="0 0 109 59" fill="none">
              <path d="M104 54C98 21 76 9 61 13C44 17 46 37 61 32C74 28 58 0 6 14M19 3Q12 10 5 14L20 22" />
            </svg>
            flip through
          </span>
        )}
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {index + 1} of {photos.length}. {front.alt}. {front.caption}
      </span>
    </div>
  )
}

export function HomeSection() {
  const [lead, ...rest] = site.intro.split(/\n{2,}/).filter(Boolean)
  return (
    <Section id="home" label="Home" className="intro">
      <div className="intro-copy">
        <p className="intro-name">{site.name}</p>
        <h1>Hey, I’m <b>Hadi.</b></h1>
        <p className="intro-lead">
          {lead.split(/(sync\. labs)/).map((part, i) =>
            part === "sync. labs" ? <Link key={i} to="/experiences#sync-labs">{part}</Link> : part,
          )}
        </p>
        {rest.map(paragraph => <p className="intro-more" key={paragraph}>{paragraph}</p>)}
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
