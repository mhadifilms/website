export type SocialLink = {
  label: string
  href: string
}

export type SiteConfig = {
  name: string
  shortName?: string
  /** One paragraph, split into phrases. Each phrase has the shot that plays with it. */
  intro: { text: string; media: string }[]
  description: string
  email: string
  bio: string
  /** Archive picks have a slug. External highlights and Substack writing have an href. */
  featuredWork: {
    slug?: string
    title: string
    medium: string
    summary: string
    image: string
    /** Silent loop for the Macintosh. The cover plays its part when there is none. */
    clip?: string
    category?: ArchiveCategory
    href?: string
  }[]
  selectedWriting: { title: string; href: string; date: string }[]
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
