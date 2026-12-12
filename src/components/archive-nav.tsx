import { useEffect, useRef } from "react"
import { ChevronDown } from "lucide-react"
import { Link } from "react-router-dom"
import { ARCHIVE_CATEGORY_ORDER, archiveCategorySlug } from "@/lib/archive-utils"

export function ArchiveNav() {
  const menuRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const closeOutside = (event: Event) => {
      const menu = menuRef.current
      if (menu && !menu.contains(event.target as Node)) menu.open = false
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      const menu = menuRef.current
      if (event.key === "Escape" && menu?.open) {
        menu.open = false
        menu.querySelector("summary")?.focus()
      }
    }
    document.addEventListener("pointerdown", closeOutside)
    // WebKit can blur the summary without focusing the clicked link. Closing
    // on blur would remove the link before it receives its click.
    document.addEventListener("focusin", closeOutside)
    document.addEventListener("keydown", closeOnEscape)
    return () => {
      document.removeEventListener("pointerdown", closeOutside)
      document.removeEventListener("focusin", closeOutside)
      document.removeEventListener("keydown", closeOnEscape)
    }
  }, [])

  return (
    <details ref={menuRef} className="archive-shortcuts">
      <summary aria-label="Open archive menu"><ChevronDown size={16} aria-hidden="true" /></summary>
      <div>
        {ARCHIVE_CATEGORY_ORDER.map(category => (
          <Link key={category} to={`/archives/${archiveCategorySlug(category)}`}
            onClick={() => { if (menuRef.current) menuRef.current.open = false }}>
            {category}
          </Link>
        ))}
      </div>
    </details>
  )
}
