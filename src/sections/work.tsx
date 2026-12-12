import { ArrowRight, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Section } from "@/components/section"
import { site } from "@/content/generated"
import { archiveEntryPath } from "@/lib/archive-utils"
import { formatContentDate } from "@/lib/content-date"

export function WorkSection() {
  return (
    <Section id="work" label="Work" className="selected-work">
      <div className="section-heading">
        <h2>Some of my <b>work</b></h2>
        <Link to="/archives">View archives <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      <div className="work-wall">
        {site.featuredWork.map(item => (
          <article key={item.slug} className="project">
            <svg className="project-string" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 1.5Q50 11 100 1.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <Link className="project-link" to={archiveEntryPath(item)}>
              <img src={item.image} alt="" width="640" height="480" loading="lazy" />
              <h3>{item.title}</h3>
            </Link>
            <p className="project-medium">{item.medium}</p>
            <p>{item.summary}</p>
          </article>
        ))}
      </div>
      {site.selectedWriting.length > 0 && (
        <section className="writing-picks" aria-label="Writing">
          <div className="section-heading">
            <h2>Creative <b>Chaos</b></h2>
            <Link to="/writing">All writing <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          {site.selectedWriting.map(post => (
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
