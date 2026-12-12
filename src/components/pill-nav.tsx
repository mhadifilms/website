import { Link, useLocation } from "react-router-dom"
import { moveSectionFocus } from "@/lib/section-navigation"
import { portfolioSections } from "../../shared/portfolio-sections"

const sections = portfolioSections("").filter(section => section.id !== "experiences")

// Compact return navigation on standalone archive entries and photo galleries.
export function PillNav() {
  const location = useLocation()
  return (
    <nav
      aria-label="Sections"
      onKeyDown={moveSectionFocus}
      className="fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto grid h-12 w-[calc(100vw-1rem)] max-w-[400px] grid-cols-4 rounded-full border border-black/10 bg-white/90 p-1 shadow-lg backdrop-blur-md sm:bottom-7"
    >
      {sections.map(section => (
        <Link
          key={section.id}
          to={section.path}
          aria-current={location.pathname.startsWith(`${section.path}/`) ? "page" : undefined}
          className="flex items-center justify-center rounded-full text-sm font-medium text-black/70 hover:text-black focus-visible:ring-2 aria-[current=page]:bg-black/5 aria-[current=page]:text-black"
        >
          {section.label}
        </Link>
      ))}
    </nav>
  )
}
