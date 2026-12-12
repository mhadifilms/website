// Resolve editorial picks against the same public sources used for archive links.
// A withdrawn article must never fall back to its old imported excerpt.
export function portfolioContent(site, archives, { posts, managedPaths }) {
  const entries = new Map()
  const managed = new Set(managedPaths.map(path => path.split("/").pop()))
  for (const { slug, category, unlisted } of archives) {
    if (unlisted || (category === "Writings" && managed.has(slug))) continue
    entries.set(slug, { category })
  }
  for (const { path } of posts) entries.set(path.split("/").pop(), { category: "Writings", nativePath: path })

  const featuredWork = (site.featuredWork ?? []).flatMap(pick => {
    const entry = entries.get(pick.slug)
    if (!entry) return []
    const { slug, title, medium, summary, image } = pick
    return [{ slug, title, medium, summary, image, ...entry }]
  })
  // Rank only published posts. A missing pick leaves its space for a recent essay.
  const { writingPicks = [], ...settings } = site
  const rank = path => {
    const index = writingPicks.indexOf(path.split("/").pop())
    return index === -1 ? writingPicks.length : index
  }
  const selectedWriting = posts
    .filter(post => !featuredWork.some(item => item.nativePath === post.path))
    .sort((a, b) => rank(a.path) - rank(b.path) || Date.parse(b.snapshot.date) - Date.parse(a.snapshot.date))
    .slice(0, 3)
    .map(({ path, snapshot }) => ({ path, title: snapshot.title, date: snapshot.date }))

  return { ...settings, featuredWork, selectedWriting }
}
