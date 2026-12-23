// Resolve editorial picks against the public archive. Unlisted entries drop out.
// A pick with its own href and no archive slug is an external highlight.
export function portfolioContent(site, archives) {
  const entries = new Map(archives.filter(entry => !entry.unlisted).map(entry => [entry.slug, entry]))
  const open = entry => ({
    slug: entry.slug,
    category: entry.category,
    // Writing opens on Substack rather than on a page of its own.
    ...(entry.category === "Writings" && { href: entry.href }),
  })

  const featuredWork = (site.featuredWork ?? []).flatMap(({ slug, ...pick }) => {
    if (!slug) return pick.href ? [pick] : []
    const entry = entries.get(slug)
    return entry ? [{ ...pick, ...open(entry) }] : []
  })

  // The story has to read whole, so a piece that no longer resolves keeps its words.
  const story = (site.story ?? []).map(({ slug, ...piece }) => {
    const entry = entries.get(slug)
    return entry ? { ...piece, ...open(entry) } : { text: piece.text }
  })

  const { writingPicks = [], ...settings } = site
  const selectedWriting = writingPicks.flatMap(({ slug, opening }) => {
    const entry = entries.get(slug)
    return entry ? [{ href: entry.href, title: entry.title, date: entry.date, opening }] : []
  })

  return { ...settings, story, featuredWork, selectedWriting }
}
