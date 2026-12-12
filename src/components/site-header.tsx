import { Link } from "react-router-dom"
import { site } from "@/content/generated"
import { moveSectionFocus } from "@/lib/section-navigation"
import { SUBSTACK_URL } from "@/lib/archive-utils"
import { ArchiveNav } from "./archive-nav"

export function SiteHeader({ activeId }: { activeId: string }) {
  return (
    <header className="site-header">
      <nav aria-label="Sections" className="portfolio-width" onKeyDown={moveSectionFocus}>
        <Link className="site-name" to="/" aria-label="Home" aria-current={activeId === "home" ? "page" : undefined}>
          <span className="monogram" aria-hidden="true">mh.</span>
          <span>{site.name}</span>
        </Link>
        <Link to="/work" aria-current={activeId === "work" ? "page" : undefined}>Work</Link>
        <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer">Writing</a>
        <Link to="/about" aria-current={["about", "experiences"].includes(activeId) ? "page" : undefined}>About</Link>
        <span className="archives-links">
          <Link to="/archives" aria-current={activeId === "archives" ? "page" : undefined}>Archives</Link>
          <ArchiveNav />
        </span>
      </nav>
    </header>
  )
}
