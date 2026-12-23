export type SocialLink = {
  label: string
  href: string
}

/** Where a pick opens: an archive entry on this site, or a link somewhere else. */
type Destination = {
  slug?: string
  category?: ArchiveCategory
  href?: string
}

/** One stretch of the story. A stretch that opens something can drop a photo of it too. */
export type StoryPiece = Destination & {
  text: string
  image?: string
  alt?: string
  caption?: string
}

/** The physical thing a project hangs from the string as. */
export type WorkForm =
  | "print" | "film" | "booth" | "grain" | "pass" | "cassette"
  | "slate" | "ticket" | "floppy" | "photos" | "card"

export type WorkItem = Destination & {
  title: string
  summary: string
  form: WorkForm
  /** Pictures on the object, for the forms that have any. */
  images?: string[]
}

export type SiteConfig = {
  name: string
  shortName?: string
  intro: string
  /** Words in the introduction that open something. Their picture shows on the Macintosh. */
  introLinks: { text: string; href: string; image: string }[]
  description: string
  email: string
  portrait: { image: string; alt: string; caption: string }
  /** The pieces join into one text. A blank line starts a new paragraph. */
  story: StoryPiece[]
  featuredWork: WorkItem[]
  selectedWriting: { title: string; href: string; date: string; opening: string }[]
  socials: SocialLink[]
}

export type Experience = {
  title: string
  slug: string
  order: number
  company: string
  role: string
  location?: string
  dateStart: string
  dateEnd?: string
  summary: string
  tags?: string[]
  href?: string
  visitLabel?: string
  logo?: string
  logoFit?: "contain" | "cover"
  media?: ExperienceMedia[]
  html: string
}

export type ExperienceMedia = {
  type: "youtube" | "vimeo" | "iframe" | "image" | "link"
  url: string
  title?: string
  thumbnail?: string
}

export type ArchivePlatform = "Linkedin" | "Twitter" | "Instagram" | "Substack" | "YouTube" | "Website"
export type ArchiveCategory = "Writings" | "Vlogumentaries" | "Films & Commercials" | "Photography" | "Tools" | "Miscellaneous"
export type ProjectType = ArchiveCategory
export type ProjectStatus = "Active" | "Archive"
export type ArchiveEntryType = "Article" | "Video" | "Post" | "Tool" | "Prototype" | "Project" | "Photo"
export type ArchiveFormat =
  | "essay"
  | "video"
  | "podcast"
  | "short-film"
  | "commercial"
  | "photo-set"
  | "tool"
  | "team"

export type Project = {
  slug: string
  title: string
  order: number
  category: ArchiveCategory
  type?: ProjectType
  status?: ProjectStatus
  dateStart?: string
  dateEnd?: string
  image?: string
  summary: string
  href?: string
  relatedExperience?: string
  platforms?: ArchivePlatform[]
  featured?: boolean
  html: string
}

export type ArchiveItem = {
  slug: string
  platform: ArchivePlatform
  category: ArchiveCategory
  format: ArchiveFormat
  projectType?: ProjectType
  entryType: ArchiveEntryType
  project: string
  title: string
  dek: string
  image: string
  href: string
  date: string
  unlisted?: boolean
  galleryDimensions?: [number, number][]
  displayDate?: string
  summary?: string
  role?: string
  credits?: string
  gallery?: string[]
  galleryCategories?: Record<string, string[]>
  relatedEntries?: string[]
  seoTitle?: string
  seoDescription?: string
  featured?: boolean
}
