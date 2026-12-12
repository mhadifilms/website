import { useState } from "react"
import { m } from "framer-motion"
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react"
import { useLocation } from "react-router-dom"

import type { Experience, ExperienceMedia as ExperienceMediaItem } from "@/content/types"
import { projects } from "@/content/generated"
import { openArchiveFolder, relatedSeriesForExperience } from "@/lib/archive-utils"
import { useNativeArchives } from "@/cms/use-native-archives"

function formatYear(date?: string) {
  if (!date) return ""
  return new Date(date).getUTCFullYear().toString()
}

function formatDateRange(start: string, end?: string) {
  const startYear = formatYear(start)
  if (end && formatYear(end) === startYear) return startYear
  const endYear = end ? formatYear(end) : "Present"
  return `${startYear} to ${endYear}`
}

function withBase(path?: string) {
  if (!path) return undefined
  if (/^https?:/.test(path)) return path
  const base = import.meta.env.BASE_URL.replace(/\/+$/, "")
  const clean = path.replace(/^\//, "")
  return `${base}/${clean}`
}

export function Timeline({ items }: { items: Experience[] }) {
  const { hash } = useLocation()
  const [activeSlug, setActiveSlug] = useState(hash.slice(1))

  function toggle(slug: string) {
    const next = slug === activeSlug ? "" : slug
    setActiveSlug(next)
    window.history.replaceState(window.history.state, "", next ? `/experiences#${next}` : "/experiences")
  }

  return (
    <div className="experience-rows">
      {items.map(item => {
        const open = item.slug === activeSlug
        const media = item.media?.filter(entry => entry.type !== "link" || entry.url !== item.href)
        return (
          <article key={item.slug}>
            <h3>
              <button
                type="button"
                id={`experience-${item.slug}`}
                aria-controls={`experience-panel-${item.slug}`}
                aria-expanded={open}
                onClick={() => toggle(item.slug)}
              >
                <span className="company">{item.company}</span>
                <span>{item.role}</span>
                <span className="tenure">{formatDateRange(item.dateStart, item.dateEnd)}</span>
                <ChevronDown size={20} aria-hidden="true" />
              </button>
            </h3>
            <div id={`experience-panel-${item.slug}`} className="experience-detail" hidden={!open}>
              {open && <>
                <div>
                  <p>{item.summary}</p>
                  {item.html && <div className="prose-content" dangerouslySetInnerHTML={{ __html: item.html }} />}
                  <RelatedWork experienceSlug={item.slug} />
                  <ExperienceMedia items={media} />
                  {item.href && <a className="text-link" href={item.href} target="_blank" rel="noreferrer">
                    {item.visitLabel ?? `Visit ${item.company}`} <ArrowUpRight size={17} aria-hidden="true" />
                  </a>}
                </div>
                {item.logo && <img className="company-logo" style={{ objectFit: item.logoFit }} src={withBase(item.logo)} alt="" loading="lazy" />}
              </>}
            </div>
          </article>
        )
      })}
    </div>
  )
}

function RelatedWork({ experienceSlug }: { experienceSlug: string }) {
  const archives = useNativeArchives()
  const groups = relatedSeriesForExperience(experienceSlug, projects, archives)
  if (!groups.length) return null

  return (
    <div className="related-projects" role="group" aria-label="Related work">
      {groups.map(({ project, entries }) => (
        <button key={project.slug} type="button" onClick={() => openArchiveFolder(project.category, project.slug)}>
          {project.title}
          <span>{entries.length} {entries.length === 1 ? "file" : "files"}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

type ExperienceMediaProps = {
  items?: ExperienceMediaItem[]
}

function getYouTubeId(url: string) {
  return url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/)?.[1]
}

function getVimeoId(url: string) {
  return url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1]
}

function embedSrcFor(item: ExperienceMediaItem) {
  if (item.type === "youtube") {
    const id = getYouTubeId(item.url)
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : item.url
  }
  if (item.type === "vimeo") {
    const id = getVimeoId(item.url)
    return id ? `https://player.vimeo.com/video/${id}` : item.url
  }
  if (item.type === "iframe") return item.url
  return undefined
}

function ExperienceMedia({ items }: ExperienceMediaProps) {
  if (!items || items.length === 0) return null

  return (
    <div className="mt-7 grid gap-4">
      {items.map((item, index) => {
        const title = item.title ?? "Experience media"
        const embedSrc = embedSrcFor(item)

        if (item.type === "image") {
          return (
            <figure key={`${item.url}-${index}`} className="overflow-hidden border border-black/10 bg-white/35 p-2">
              <img
                src={withBase(item.url)}
                alt={title}
                loading="lazy"
                decoding="async"
                className="aspect-video w-full object-cover"
              />
            </figure>
          )
        }

        if (embedSrc) {
          return (
            <div key={`${item.url}-${index}`} className="overflow-hidden border border-black/10 bg-white/35 p-2">
              <iframe
                src={embedSrc}
                title={title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="aspect-video w-full"
              />
            </div>
          )
        }

        return (
          <m.a
            key={`${item.url}-${index}`}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="group inline-flex w-fit items-center gap-2 rounded-full border border-black/15 bg-white/35 px-4 py-2 text-sm font-light uppercase tracking-[0.18em] text-black/60 transition hover:border-black/30 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
          >
            {title}
            <ArrowUpRight className="size-4 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.8} />
          </m.a>
        )
      })}
    </div>
  )
}
