import { useLayoutEffect, useRef } from "react"
import { Link, useLocation } from "react-router-dom"
import { moveSectionFocus } from "@/lib/section-navigation"
import { portfolioSections } from "../../shared/portfolio-sections"

const sections = portfolioSections("")

/** The bar at the bottom of every page. On the homepage, activeId follows the scroll. */
export function PillNav({ activeId }: { activeId?: string }) {
  const { pathname } = useLocation()
  const current = activeId ?? sections.find(section => pathname.startsWith(`${section.path}/`))?.id
  const nav = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const element = nav.current!
    const place = () => {
      const link = element.querySelector<HTMLElement>("[aria-current]")
      element.style.setProperty("--x", `${link?.offsetLeft ?? 0}px`)
      element.style.setProperty("--w", `${link?.offsetWidth ?? 0}px`)
    }
    place()
    const resize = new ResizeObserver(place)
    resize.observe(element)
    return () => resize.disconnect()
  }, [current])

  return (
    <nav ref={nav} aria-label="Sections" className="pill-nav" onKeyDown={moveSectionFocus}>
      {sections.map(({ id, path, label }) => (
        <Link key={id} to={path} aria-current={id === current ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  )
}
