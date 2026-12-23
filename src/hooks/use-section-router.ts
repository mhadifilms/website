import { useEffect, useLayoutEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import { portfolioSections } from "../../shared/portfolio-sections"
import { site } from "@/content/generated"

const sections = portfolioSections(site.description)

function sectionForPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/"
  const sectionPath = path.startsWith("/archives/") ? "/archives" : path
  return sections.find(section => section.path === sectionPath) ?? sections[0]
}

// The opening pins the introduction and the story to one screen, so it marks
// where the story starts and the best place to land in it.
function spotFor(id: string, kind: "start" | "landing") {
  const mark = document.querySelector<HTMLElement>(`[data-${kind}="${id}"]`)
  return mark?.offsetParent ? mark : document.getElementById(id)
}

export function useSectionRouter() {
  const location = useLocation()
  const [activeId, setActiveId] = useState(() => sectionForPath(location.pathname).id)

  useLayoutEffect(() => {
    // On a return from the reader the browser may already have restored a
    // passive section URL. Resolve that URL before the first painted frame.
    const target = sectionForPath(window.location.pathname)
    const role = target.id === "experiences" && window.location.hash
      ? document.getElementById(`experience-${window.location.hash.slice(1)}`)
      : null
    const element = role ?? document.getElementById(target.id)
    if (target.id === "home") window.scrollTo({ top: 0, behavior: "instant" })
    else (role ?? spotFor(target.id, "landing"))?.scrollIntoView({ block: "start", behavior: "instant" })
    if (location.key !== "default") element?.focus({ preventScroll: true })
  }, [location.key, location.pathname])

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      // A click changes the URL before the page moves. Until it has, this would put the old section back.
      if ((window.history.state?.key ?? "default") !== location.key) return
      // A long archive and a short introduction can both fill the viewport.
      // Track the section at the reading line, independent of its total height.
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      const line = atBottom ? window.innerHeight : Math.min(window.innerHeight * 0.3, 240)
      let current = sections[0]
      for (const section of sections) {
        // Looked up every time, because turning a phone can swap the opening for two plain sections.
        const node = spotFor(section.id, "start")
        // A jump stops below anything pinned to the top, which can be past the line.
        const stop = node ? parseFloat(getComputedStyle(node).scrollMarginTop) + 4 : 0
        if (node && node.getBoundingClientRect().top <= Math.max(line, stop)) current = section
      }
      setActiveId(current.id)
      const path = window.location.pathname.replace(/\/+$/, "") || "/"
      if (!sections.some(section => section.path === path) && !/^\/archives\/[^/]+$/.test(path)) return
      if (sectionForPath(path).id !== current.id) {
        // Retain React Router's key and index for Back from a linked item.
        const folder = current.id === "archives" && document.querySelector<HTMLElement>("[data-folder]")?.dataset.folder
        const role = current.id === "experiences" && document.querySelector(".experience-rows [aria-expanded=true]")?.id.slice("experience-".length)
        const hash = folder || role
        window.history.replaceState(window.history.state, "", hash ? `${current.path}#${hash}` : current.path)
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    schedule()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [location.key])

  return activeId
}
