// Resolve editorial picks against the same public sources used for archive links.
// A withdrawn article must never fall back to its old imported excerpt.
export function portfolioContent(site, archives, { posts, managedPaths }) {
  const entries = new Map()
  const managed = new Set(managedPaths.map(path => path.split("/").pop()))
  for (const { slug, category, unlisted, platform, href } of archives) {
    if (unlisted || (category === "Writings" && managed.has(slug))) continue
    const youtube = platform === "YouTube" && /^https:\/\/(?:www\.)?youtube\.com\/watch\?v=[\w-]+$/.test(href)
    entries.set(slug, { category, video: youtube ? { type: "youtube", src: href } : undefined })
  }
  for (const { path, snapshot } of posts) {
    const slug = path.split("/").pop()
    const pick = site.featuredWork?.find(item => item.slug === slug)
    // A matching poster identifies the exact clip in a multi-video essay.
    const clip = pick?.image && snapshot.document?.content?.find(node =>
      node.type === "nativeVideo" && node.attrs?.poster === pick.image &&
      /^\/publishing\/media\/[\w-]+\.mp4$/.test(node.attrs.src),
    )
    entries.set(slug, {
      category: "Writings",
      nativePath: path,
      video: clip ? { type: "file", src: clip.attrs.src } : undefined,
    })
  }

  const featuredWork = (site.featuredWork ?? []).flatMap(pick => {
    const entry = entries.get(pick.slug)
    if (!entry) return []
    const { slug, title, medium, summary, image, sideImages } = pick
    return [{ slug, title, medium, summary, image, sideImages, ...entry }]
  })
  const recentWriting = posts
    .filter(post => !featuredWork.some(item => item.nativePath === post.path))
    .sort((a, b) => Date.parse(b.snapshot.date) - Date.parse(a.snapshot.date))
    .slice(0, 3)
    .map(({ path, snapshot }) => ({ path, title: snapshot.title, date: snapshot.date }))

  return { ...site, featuredWork, recentWriting }
}
