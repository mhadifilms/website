import { collectionPage, focusCollectionPage } from "@/lib/collection-pagination";
import { CollectionPagination } from "@/components/collection-pagination"
import { useEffect, useMemo, useRef, useState } from "react"
import { m, useReducedMotion } from "framer-motion"
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from "lucide-react"

import type { ArchiveCategory, ArchiveItem, Project } from "@/content/types"
import {
  ARCHIVE_CATEGORY_ORDER,
  ARCHIVE_OPEN_FOLDER_EVENT,
  archiveCategoryFromSlug,
  archiveCategorySlug,
  SUBSTACK_URL,
  archiveFormatLabel,
  openArchiveFolder,
  type ArchiveOpenFolderDetail,
} from "@/lib/archive-utils"
import { cn } from "@/lib/utils"
import { EntryLink } from "@/components/entry-link"

import "./archive-folders.css"

type ArchiveFoldersProps = {
  items: ArchiveItem[]
  projects: Project[]
}

type CategoryFolder = {
  category: ArchiveCategory
  items: ArchiveItem[]
  projects: Project[]
}

export function ArchiveFolders({ items, projects }: ArchiveFoldersProps) {
  const pathSlug = window.location.pathname.match(/^\/archives\/([^/]+)\/?$/)?.[1]
  const [openCategory, setOpenCategory] = useState<ArchiveCategory | null>(() =>
    archiveCategoryFromSlug(pathSlug ?? window.location.hash.slice(1)) ?? null,
  )
  const [focusSeries, setFocusSeries] = useState<string | null>(null)
  const restoreFocus = useRef<ArchiveCategory | null>(null)

  useEffect(() => {
    if (pathSlug && archiveCategoryFromSlug(pathSlug)) {
      window.history.replaceState(window.history.state, "", `/archives#${pathSlug}`)
    }
    const handleOpen = (event: Event) => {
      const { category, series } = (event as CustomEvent<ArchiveOpenFolderDetail>).detail
      setOpenCategory(category)
      setFocusSeries(series ?? null)
    }
    window.addEventListener(ARCHIVE_OPEN_FOLDER_EVENT, handleOpen)
    return () => window.removeEventListener(ARCHIVE_OPEN_FOLDER_EVENT, handleOpen)
  }, [pathSlug])

  useEffect(() => {
    if (!openCategory && restoreFocus.current) {
      document.getElementById("archives")?.scrollIntoView({ block: "start", behavior: "instant" })
      document.getElementById(archiveCategorySlug(restoreFocus.current))?.focus({ preventScroll: true })
      restoreFocus.current = null
    }
  }, [openCategory])

  const folders = useMemo<CategoryFolder[]>(() => {
    return ARCHIVE_CATEGORY_ORDER.map((category) => {
      const categoryItems = items
        .filter((item) => !item.unlisted && item.category === category)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      const categoryProjects = projects
        .filter((project) => project.category === category && categoryItems.some((item) => item.project === project.slug))
        .sort((a, b) => a.order - b.order)
      return {
        category,
        items: categoryItems,
        projects: categoryProjects,
      }
    })
  }, [items, projects])

  const openFolder = folders.find((folder) => folder.category === openCategory) ?? null

  if (openFolder) {
    return (
      <FolderView
        key={`${openFolder.category}:${focusSeries || ""}`}
        folder={openFolder}
        focusSeries={focusSeries}
        onBack={() => {
          restoreFocus.current = openFolder.category
          window.history.replaceState(window.history.state, "", "/archives")
          setOpenCategory(null)
          setFocusSeries(null)
        }}
      />
    )
  }

  return (
    <div className="archive-folders">
      {folders.map(({ category, items }) => (
        <button key={category} type="button" id={archiveCategorySlug(category)}
          onClick={() => openArchiveFolder(category)}>
          <span className="sr-only">Folder </span>
          <svg className="folder-icon" aria-hidden="true" viewBox="0 0 56 46" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 41V7H21L25 12H51V41Z" fill="#e4e0d2" />
            <rect x="13" y="15" width="30" height="21" fill="white" />
            <path d="M5 20H51V41H5Z" fill="#f2f0e8" />
          </svg>
          <span className="folder-title">{category}</span>
          <span className="folder-count">{items.length} {items.length === 1 ? "file" : "files"}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

const FOLDER_DESCRIPTIONS: Record<ArchiveCategory, string> = {
  Writings: "Essays, notes, and things I’m figuring out.",
  Vlogumentaries: "Life as it happens, stories as I find them.",
  "Films & Commercials": "Stories made for the screen.",
  Photography: "Places, people, and moments worth keeping.",
  Tools: "Things I’ve built to make other things possible.",
  Miscellaneous: "The experiments that found their own way here.",
}
type FolderFilters = { query: string; collection: string; sort: string; page: number }
const DEFAULT_FILTERS: FolderFilters = {query:"", collection:"all", sort:"newest", page:1}

function savedFilters(category: string): FolderFilters {
  try {
    const saved = JSON.parse(sessionStorage.getItem(`archive-filters:${category}`) || "null")
    if (saved && typeof saved.query === "string" && typeof saved.collection === "string" && ["newest", "oldest", "title"].includes(saved.sort)) return {...saved, page:Number.isSafeInteger(saved.page) && saved.page > 0 ? saved.page : 1}
  } catch { /* Storage is optional, including in private browsing. */ }
  return DEFAULT_FILTERS
}

function FolderView({ folder, focusSeries, onBack }: {
  folder: CategoryFolder
  focusSeries: string | null
  onBack: () => void
}) {
  const reducedMotion = useReducedMotion()
  const heading = useRef<HTMLHeadingElement>(null)
  const entered = useRef(false)
  const search = useRef<HTMLInputElement>(null)
  const pageStart = useRef<HTMLDivElement>(null)
  const [filters, setFilters] = useState<FolderFilters>(() => ({
    ...savedFilters(folder.category),
    ...(focusSeries ? {collection:focusSeries,query:"",page:1} : {}),
  }))
  const collections = folder.projects.filter(project => folder.items.some(item => item.project === project.slug))
  const hasLoose = folder.items.some(item => !collections.some(project => project.slug === item.project))
  const collection = collections.some(p => p.slug === filters.collection) || (hasLoose && filters.collection === "loose") ? filters.collection : "all"
  const activeProject = collections.find(p => p.slug === collection)
  const query = filters.query.trim().toLocaleLowerCase()
  const visible = folder.items.filter(item => {
    const inCollection = collection === "all" || (collection === "loose" ? !collections.some(p => p.slug === item.project) : item.project === collection)
    return inCollection && `${item.title} ${item.dek} ${item.summary || ""}`.toLocaleLowerCase().includes(query)
  }).sort((a,b) => filters.sort === "title" ? a.title.localeCompare(b.title) : (new Date(b.date).getTime() - new Date(a.date).getTime()) * (filters.sort === "oldest" ? -1 : 1))
  const pagination = collectionPage(visible.length, filters.page)
  const pageItems = visible.slice(pagination.start, pagination.end)
  const update = (change: Partial<FolderFilters>) => setFilters(previous => ({...previous, ...change, page:1}))
  const changePage = (page: number) => {
    setFilters(previous => ({...previous, page}))
    focusCollectionPage(pageStart.current)
  }
  useEffect(() => {
    try { sessionStorage.setItem(`archive-filters:${folder.category}`, JSON.stringify(filters)) } catch { /* Optional persistence. */ }
  }, [filters, folder.category])

  return (
    <m.div
      initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
      transition={{duration:reducedMotion ? 0 : .2}}
      onAnimationComplete={() => {
        if (entered.current) return
        entered.current = true
        heading.current?.closest(".archive-library")?.scrollIntoView({block:"start",behavior:"instant"})
        heading.current?.focus({preventScroll:true})
      }}
      className="archive-library"
      data-folder={archiveCategorySlug(folder.category)}
    >
      <button type="button" onClick={onBack} className="archive-library-back">
        <ArrowLeft size={17} aria-hidden="true" /> All folders
      </button>
      <header className="archive-library-header">
        <h3 ref={heading} tabIndex={-1}>{folder.category}</h3>
        <p>{FOLDER_DESCRIPTIONS[folder.category]}</p>
        {folder.category === "Photography" && <p>{folder.items.length} collections · {folder.items.reduce((total, item) => total + (item.gallery?.length ?? 0), 0).toLocaleString()} photographs</p>}
        {folder.category === "Writings" && <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer" className="archive-writing-link">Read Creative Chaos on Substack <ArrowUpRight size={16} aria-hidden="true" /></a>}
      </header>
      <div className="archive-library-controls">
        <label className="archive-library-search">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">Search {folder.category.toLowerCase()}</span>
          <input ref={search} type="search" placeholder={folder.category === "Writings" ? "Find a thought…" : "Find something…"} value={filters.query} onChange={e => update({query:e.target.value})} />
        </label>
        <label className="archive-library-sort">Sort by
          <select value={filters.sort} onChange={e => update({sort:e.target.value})}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title A–Z</option>
          </select>
        </label>
      </div>
      {(collections.length > 1 || (collections.length > 0 && hasLoose)) && <div className="archive-library-collections" role="group" aria-label="Filter by collection">
        <button type="button" aria-pressed={collection === "all"} onClick={() => update({collection:"all"})}>All work <span>{folder.items.length}</span></button>
        {collections.map(project => <button key={project.slug} type="button" aria-pressed={collection === project.slug} onClick={() => update({collection:project.slug})}>{project.title}<span>{folder.items.filter(item => item.project === project.slug).length}</span></button>)}
        {hasLoose && <button type="button" aria-pressed={collection === "loose"} onClick={() => update({collection:"loose"})}>Other work</button>}
      </div>}
      {activeProject && <p className="archive-collection-description">{activeProject.summary}</p>}
      <div className="archive-library-results collection-page-start" ref={pageStart} tabIndex={-1}>
        <p role="status">{visible.length > 0 ? `${pagination.start+1}–${pagination.end} of ` : ""}{visible.length} {folder.category === "Writings" ? (visible.length === 1 ? "piece" : "pieces") : (visible.length === 1 ? "entry" : "entries")}{query ? ` matching “${filters.query.trim()}”` : collection !== "all" ? ` in ${activeProject?.title || "Other work"}` : " to explore"}</p>
        {(query || collection !== "all") && <button type="button" onClick={() => {update({query:"",collection:"all"}); search.current?.focus()}}>Clear filters <X size={14} aria-hidden="true" /></button>}
      </div>
      <CollectionPagination page={pagination.page} count={pagination.count} onChange={changePage} position="top" />
      <div className="archive-library-list">
        {pageItems.map((item, index) => <EntryLink key={item.slug} item={item} className={cn("archive-library-entry", pagination.page === 1 && index === 0 && !query && filters.sort === "newest" && "is-featured")}>
          {item.image && <div className="archive-entry-image"><img src={item.image} alt="" loading="lazy" decoding="async" /></div>}
          <div className="archive-entry-copy">
            <div className="archive-entry-meta"><time dateTime={item.date}>{item.displayDate ?? new Date(item.date).toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})}</time><span>{item.category === "Photography" ? `${item.gallery?.length ?? 0} photographs` : archiveFormatLabel(item.format)}</span></div>
            <h4>{item.title}</h4>
            {(item.dek || item.summary) && <p>{item.dek || item.summary}</p>}
            {collection === "all" && collections.length > 1 && <span className="archive-entry-collection">{collections.find(p => p.slug === item.project)?.title || "Other work"}</span>}
          </div>
          <ArrowUpRight className="archive-entry-arrow" size={20} aria-hidden="true" />
        </EntryLink>)}
      </div>
      <CollectionPagination page={pagination.page} count={pagination.count} onChange={changePage} position="bottom" />
      {visible.length === 0 && <div className="archive-library-empty">
        <h4>{folder.items.length ? "Nothing here matches yet." : "This folder is still taking shape."}</h4>
        <p>{folder.items.length ? "Try another word or browse all the work in this folder." : "Come back for new work, or explore another folder."}</p>
        <button type="button" onClick={() => {if (!folder.items.length) onBack(); else {setFilters(DEFAULT_FILTERS); search.current?.focus()}}}>{folder.items.length ? "Show all work" : "Explore folders"}</button>
      </div>}
    </m.div>
  )
}
