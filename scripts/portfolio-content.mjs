// Resolve editorial picks against the public archive. Unlisted entries drop out.
// A pick with its own href and no archive slug is an external highlight.
export function portfolioContent(site, archives) {
  const entries = new Map(archives.filter(entry => !entry.unlisted).map(entry => [entry.slug, entry]))
  const writing = archives.filter(entry => !entry.unlisted && entry.category === "Writings")

  const featuredWork = (site.featuredWork ?? []).flatMap(pick => {
    const { slug, title, medium, summary, image, clip, href } = pick
    const shown = { title, medium, summary, image, ...(clip && { clip }) }
    if (!slug) return href ? [{ ...shown, href }] : []
    const entry = entries.get(slug)
    if (!entry) return []
    // Writing opens on Substack rather than on a page of its own.
    const external = entry.category === "Writings" ? { href: entry.href } : {}
    return [{ slug, ...shown, category: entry.category, ...external }]
  })

  const { writingPicks = [], ...settings } = site
  const rank = entry => {
    const index = writingPicks.indexOf(entry.slug)
    return index === -1 ? writingPicks.length : index
  }
  const selectedWriting = writing
    .filter(entry => !featuredWork.some(item => item.slug === entry.slug))
    .sort((a, b) => rank(a) - rank(b) || Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 3)
    .map(({ href, title, date }) => ({ href, title, date }))

  return { ...settings, featuredWork, selectedWriting }
}
