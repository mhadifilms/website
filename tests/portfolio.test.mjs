import assert from "node:assert/strict"
import { access, readFile } from "node:fs/promises"
import { test } from "node:test"
import { portfolioContent } from "../scripts/portfolio-content.mjs"
import { portfolioSections } from "../shared/portfolio-sections.js"
import { archives, site } from "../src/content/generated.ts"

const post = (slug, day) => ({
  path: `/writing/${slug}`,
  snapshot: { title: slug, date: `2026-07-0${day}`, text: "not a preview" },
})

test("work can only resolve to listed entries or live posts, even with an old imported copy", () => {
  const featuredWork = ["public", "unlisted", "removed", "moved", "unknown", "withdrawn"].map(slug => ({
    slug, title: slug, nativePath: "/invalid", category: "Tools",
  }))
  const entries = [
    { slug: "public", category: "Photography" },
    { slug: "unlisted", category: "Photography", unlisted: true },
    { slug: "removed", category: "Writings" },
    { slug: "withdrawn", category: "Writings" },
    { slug: "moved", category: "Writings" },
  ]
  const result = portfolioContent({ featuredWork }, entries, {
    posts: [post("moved", 2)],
    managedPaths: ["/archives/writings/removed", "/writing/withdrawn", "/archives/writings/moved"],
  })
  assert.deepEqual(result.featuredWork.map(item => [item.slug, item.category, item.nativePath]), [
    ["public", "Photography", undefined],
    ["moved", "Writings", "/writing/moved"],
  ])
  assert.deepEqual(result.recentWriting, [])
})

test("recent writing skips featured posts and only exports three public links, titles and dates", () => {
  const posts = [1, 4, 5, 3, 2].map(day => post("article-" + day, day))
  const result = portfolioContent({ featuredWork: [{ slug: "article-4" }] }, [], { posts, managedPaths: [] })
  assert.deepEqual(result.recentWriting.map(p => p.title), ["article-5", "article-3", "article-2"])
  assert.deepEqual(Object.keys(result.recentWriting[0]).sort(), ["date", "path", "title"])
  assert.equal(posts[0].snapshot.title, "article-1")
})

test("inline playback selects only the public video matching the chosen cover", () => {
  const source = { featuredWork: [{ slug: "demo", image: "/poster.webp" }] }
  const article = post("demo", 2)
  const clip = (poster, src) => ({ type: "nativeVideo", attrs: { poster, src } })
  article.snapshot.document = { content: [
    clip("/other.webp", "/publishing/media/other.mp4"),
    clip("/poster.webp", "https://example.com/unrelated.mp4"),
    clip("/poster.webp", "/publishing/media/demo.mp4"),
  ] }
  const build = () => portfolioContent(source, [], { posts: [article], managedPaths: [] })
  assert.deepEqual(build().featuredWork[0].video, { type: "file", src: "/publishing/media/demo.mp4" })
  article.snapshot.document.content.pop()
  assert.equal(build().featuredWork[0].video, undefined)
})

test("the section registry and generated portfolio agree with the CMS and local covers", async () => {
  const source = JSON.parse(await readFile("content/site.json", "utf8"))
  const sections = portfolioSections(site.description)
  assert.equal(sections.find(s => s.id === "work").path, "/work")
  assert.equal(new Set(sections.map(s => s.path)).size, sections.length)
  assert.ok(site.intro.trim() && site.currentWork.trim())
  assert.equal(site.intro, source.intro)
  assert.equal(site.currentWork, source.currentWork)
  assert.equal(site.description, source.description)
  for (const item of site.featuredWork) {
    assert.ok(!archives.some(entry => entry.slug === item.slug && entry.unlisted))
    for (const image of [item.image, ...(item.sideImages ?? [])]) {
      if (image.startsWith("/")) await access("public" + image)
    }
  }
  for (const photo of site.polaroids) {
    if (photo.src.startsWith("/")) await access("public" + photo.src)
  }
})
