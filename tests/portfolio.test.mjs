import assert from "node:assert/strict"
import { access, readFile } from "node:fs/promises"
import { test } from "node:test"
import { portfolioContent } from "../scripts/portfolio-content.mjs"
import { portfolioSections } from "../shared/portfolio-sections.js"
import { archives, experiences, site } from "../src/content/generated.ts"

const writing = (slug, day, extra = {}) => ({
  slug, title: slug, category: "Writings", date: `2026-07-0${day}`, href: `https://mhadimedia.substack.com/p/${slug}`, ...extra,
})

test("work resolves listed archive entries, sends writing to Substack and keeps outside highlights", () => {
  const featuredWork = [
    { slug: "public", title: "public" },
    { slug: "unlisted", title: "unlisted" },
    { slug: "essay", title: "essay" },
    { slug: "unknown", title: "unknown" },
    { title: "outside", href: "https://example.com" },
    { title: "no link" },
  ]
  const entries = [
    { slug: "public", category: "Photography", href: "https://example.com/original" },
    { slug: "unlisted", category: "Photography", unlisted: true },
    writing("essay", 1),
  ]
  const result = portfolioContent({ featuredWork }, entries)
  assert.deepEqual(result.featuredWork.map(item => [item.title, item.category, item.href]), [
    ["public", "Photography", undefined],
    ["essay", "Writings", "https://mhadimedia.substack.com/p/essay"],
    ["outside", undefined, "https://example.com"],
  ])
})

test("writing picks keep their order and opening, and skip posts that aren't public", () => {
  const settings = { writingPicks: ["article-2", "hidden", "gone", "article-1"].map(slug => ({ slug, opening: `${slug} opens here` })) }
  const entries = [writing("article-1", 1), writing("article-2", 2), writing("hidden", 3, { unlisted: true })]
  const result = portfolioContent(settings, entries)
  assert.deepEqual(result.selectedWriting, [
    { href: "https://mhadimedia.substack.com/p/article-2", title: "article-2", date: "2026-07-02", opening: "article-2 opens here" },
    { href: "https://mhadimedia.substack.com/p/article-1", title: "article-1", date: "2026-07-01", opening: "article-1 opens here" },
  ])
  assert.equal(JSON.stringify(result).includes("hidden"), false)
})

test("the story keeps every word when a piece stops resolving, but drops its link and photo", () => {
  const story = [{ text: "I moved, " }, { text: "filmed it", slug: "video", image: "/a.webp" }, { text: " and kept going", slug: "hidden", image: "/b.webp" }]
  const result = portfolioContent({ story }, [
    { slug: "video", category: "Vlogumentaries" },
    { slug: "hidden", category: "Vlogumentaries", unlisted: true },
  ])
  assert.equal(result.story.map(piece => piece.text).join(""), "I moved, filmed it and kept going")
  assert.deepEqual(result.story[1], { text: "filmed it", image: "/a.webp", slug: "video", category: "Vlogumentaries" })
  assert.deepEqual(result.story[2], { text: " and kept going" })
})

test("every old writing URL on this site points at Substack", async () => {
  const redirects = JSON.parse(await readFile("content/writing-redirects.json", "utf8"))
  assert.ok(Object.keys(redirects).length >= 34)
  for (const [from, to] of Object.entries(redirects)) {
    assert.match(from, /^\/(writing|archives\/(writings|tools))(\/|$)/)
    assert.match(to, /^https:\/\/mhadimedia\.substack\.com(\/p\/[a-z0-9-]+)?$/)
  }
  // Substack posts are writing, and writing has no page here, so every entry needs somewhere to open.
  assert.deepEqual(archives.filter(entry => entry.platform === "Substack" && entry.category !== "Writings").map(entry => entry.slug), [])
  for (const entry of archives.filter(entry => entry.category === "Writings")) {
    assert.match(entry.href ?? "", /^https:\/\//, entry.slug)
  }
})

test("local images in content exist and none point at the retired publishing folder", async () => {
  const paths = [
    ...archives.map(entry => entry.image),
    ...experiences.map(item => item.logo),
    ...site.introLinks.map(link => link.image),
    site.portrait.image,
    ...site.story.map(piece => piece.image),
    ...site.featuredWork.flatMap(item => item.images ?? []),
  ].filter(path => path?.startsWith("/"))
  for (const path of paths) {
    assert.ok(!path.startsWith("/publishing/"), path)
    await access("public" + path)
  }
})

test("the section registry and generated portfolio agree with the CMS", async () => {
  const source = JSON.parse(await readFile("content/site.json", "utf8"))
  const sections = portfolioSections(site.description)
  assert.equal(sections.find(s => s.id === "work").path, "/work")
  assert.equal(new Set(sections.map(s => s.path)).size, sections.length)
  assert.equal(site.intro, source.intro)
  // A link whose words aren't in the introduction any more would silently disappear.
  for (const link of site.introLinks) assert.equal(site.intro.split(link.text).length, 2, link.text)
  assert.deepEqual(site.story.map(piece => [piece.text, piece.slug]), source.story.map(piece => [piece.text, piece.slug]))
  assert.equal(site.description, source.description)
  // Every pick in the CMS must reach the page. One that stops resolving should fail here, not vanish.
  assert.deepEqual(site.featuredWork.map(item => item.title), source.featuredWork.map(item => item.title))
  assert.equal(site.selectedWriting.length, source.writingPicks.length)
  for (const item of site.featuredWork) {
    assert.ok(!archives.some(entry => entry.slug === item.slug && entry.unlisted))
    // Each highlight opens a page in the archive or a link somewhere else, never both or neither.
    assert.ok(Boolean(item.category && item.category !== "Writings") !== Boolean(item.href), item.title)
    // Code repositories live in the archive, not among the highlights.
    assert.ok(!archives.some(entry => entry.slug === item.slug && entry.href?.startsWith("https://github.com/")), item.title)
  }
})
