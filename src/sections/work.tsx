import { ArrowRight, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Section } from "@/components/section"
import type { StageState } from "@/components/stage"
import { site } from "@/content/generated"
import { EntryLink } from "@/components/entry-link"
import { SUBSTACK_URL } from "@/lib/archive-utils"
import { formatContentDate } from "@/lib/content-date"

export function WorkSection({ stage }: { stage: StageState }) {
  return (
    <Section id="work" label="Work" className="selected-work">
      <div className="portfolio-width">
        <h2>Some of my work</h2>
        {site.featuredWork.map((item, i) => (
          <article key={item.slug ?? item.href} className="project" data-on={stage.project === i || undefined}
            onPointerEnter={event => { if (event.pointerType === "mouse") stage.pickProject(i) }}
            onPointerLeave={() => stage.pickProject(null)}>
            <EntryLink className="project-link" item={item}>
              <h3><span>{item.title}</span></h3>
              <img src={item.image} alt="" width="640" height="480" loading="lazy" />
            </EntryLink>
            <p className="project-medium">{item.medium}</p>
            <p>{item.summary}</p>
          </article>
        ))}
        <Link className="text-link" to="/archives">Everything else is in the archives <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </Section>
  )
}

export function WritingPicks() {
  if (!site.selectedWriting.length) return null
  return (
    <section className="writing-picks" aria-label="Writing">
      <div className="section-heading">
        <h2>Creative Chaos</h2>
        <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer">Read on Substack <ArrowUpRight size={18} aria-hidden="true" /></a>
      </div>
      {site.selectedWriting.map(post => (
        <a key={post.href} href={post.href} target="_blank" rel="noopener noreferrer" className="writing-link">
          <h3>{post.title}</h3>
          <time dateTime={post.date}>{formatContentDate(post.date, "en")}</time>
        </a>
      ))}
    </section>
  )
}
