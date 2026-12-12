import { useLayoutEffect, useRef, useState } from "react"
import { ArrowRight, ArrowUpRight, Play } from "lucide-react"
import { Link } from "react-router-dom"
import { Section } from "@/components/section"
import { site } from "@/content/generated"
import { archiveEntryPath } from "@/lib/archive-utils"
import { formatContentDate } from "@/lib/content-date"

function ProjectImage({ item }: { item: typeof site.featuredWork[number] }) {
  const video = useRef<HTMLVideoElement>(null)
  const [watching, setWatching] = useState(false)
  useLayoutEffect(() => {
    if (watching) video.current?.focus({ preventScroll: true })
  }, [watching])
  const poster = <img src={item.image} alt="" width={1200} height={675} loading="lazy" />
  if (!item.video && item.sideImages?.length === 2) {
    return (
      <div className="project-image project-screens">
        <img src={item.sideImages[0]} alt="" loading="lazy" />
        {poster}
        <img src={item.sideImages[1]} alt="" loading="lazy" />
      </div>
    )
  }
  if (!item.video) return <div className="project-image">{poster}</div>

  const youtube = item.video.type === "youtube"
  const label = youtube ? "Watch on YouTube" : "Play comparison"
  const cover = <>
    {poster}
    <span className="project-play"><Play size={15} fill="currentColor" aria-hidden="true" />{label}</span>
  </>
  if (youtube || import.meta.env.SSR) {
    return (
      <a className="project-image" href={item.video.src} aria-label={`${item.title} · ${label}`}
        target="_blank" rel="noreferrer">{cover}</a>
    )
  }

  const src = item.video.src
  return (
    <>
      {!watching && (
        <button type="button" className="project-image" aria-label={`${item.title} · ${label}`}
          onClick={() => {
            const player = video.current
            if (!player) return
            player.src = src
            setWatching(true)
            void player.play().catch(() => { /* The native controls remain available. */ })
          }}>
          {cover}
        </button>
      )}
      <video className="project-image" ref={video} hidden={!watching} controls playsInline preload="none"
        aria-label={`${item.title} comparison`} />
    </>
  )
}

export function WorkSection() {
  return (
    <Section id="work" label="Work" className="selected-work">
      <div className="section-heading">
        <h2>Selected work</h2>
        <Link to="/archives">View archives <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      <div className="work-grid">
        {site.featuredWork.map(item => (
          <article key={item.slug} className="project">
            <ProjectImage item={item} />
            <Link className="project-link" to={archiveEntryPath(item)}>
              <div className="project-heading">
                <h3>{item.title}</h3>
                <span>{item.medium}</span>
                <ArrowUpRight aria-hidden="true" size={22} />
              </div>
              <p>{item.summary}</p>
            </Link>
          </article>
        ))}
      </div>
      {site.recentWriting.length > 0 && (
        <section className="writing-picks" aria-label="Writing">
          <div className="section-heading">
            <h2>Writing</h2>
            <Link to="/writing">All writing <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          {site.recentWriting.map(post => (
            <Link key={post.path} to={post.path} className="writing-link">
              <time dateTime={post.date}>{formatContentDate(post.date, "en")}</time>
              <h3>{post.title}</h3>
              <ArrowUpRight size={20} aria-hidden="true" />
            </Link>
          ))}
        </section>
      )}
    </Section>
  )
}
