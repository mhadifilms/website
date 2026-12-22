import assert from "node:assert/strict"
import { access, readFile } from "node:fs/promises"
import { test } from "node:test"
import { portfolioContent } from "../scripts/portfolio-content.mjs"
import { portfolioSections } from "../shared/portfolio-sections.js"
import { archives, site } from "../src/content/generated.ts"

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

test("without editorial picks, recent writing skips featured posts and exports three links, titles and dates", () => {
  const entries = [1, 4, 5, 3, 2].map(day => writing("article-" + day, day))
  const result = portfolioContent({ featuredWork: [{ slug: "article-4" }] }, entries)
  assert.deepEqual(result.selectedWriting.map(p => p.title), ["article-5", "article-3", "article-2"])
  assert.deepEqual(Object.keys(result.selectedWriting[0]).sort(), ["date", "href", "title"])
  assert.ok(result.selectedWriting.every(p => p.href.startsWith("https://mhadimedia.substack.com/")))
})

test("writing picks respect editorial order and fill unlisted or duplicate slots from recent posts", () => {
  const settings = {
    featuredWork: [{ slug: "article-3" }],
    writingPicks: ["article-2", "hidden", "article-1", "article-2", "article-3"],
  }
  const entries = [...[1, 2, 3, 4, 5].map(day => writing("article-" + day, day)), writing("hidden", 6, { unlisted: true })]
  const result = portfolioContent(settings, entries)
  assert.deepEqual(result.selectedWriting.map(p => p.title), ["article-2", "article-1", "article-5"])
  assert.equal(JSON.stringify(result).includes("hidden"), false)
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
  const source = JSON.parse(await readFile("content/site.json", "utf8"))
  const paths = [
    ...archives.map(entry => entry.image),
    ...source.featuredWork.map(item => item.image),
    ...[...source.intro.map(phrase => phrase.media), ...source.featuredWork.map(item => item.clip)]
      .flatMap(path => path?.endsWith(".mp4") ? [path, path.replace(/\.mp4$/, ".jpg")] : [path]),
  ].filter(path => path?.startsWith("/"))
  for (const path of paths) {
    assert.ok(!path.startsWith("/publishing/"), path)
    await access("public" + path)
  }
})

test("the section registry and generated portfolio agree with the CMS and local covers", async () => {
  const source = JSON.parse(await readFile("content/site.json", "utf8"))
  const sections = portfolioSections(site.description)
  assert.equal(sections.find(s => s.id === "work").path, "/work")
  assert.equal(new Set(sections.map(s => s.path)).size, sections.length)
  assert.ok(site.intro.every(phrase => phrase.text.trim() && phrase.media))
  assert.deepEqual(site.intro, source.intro)
  assert.equal(site.description, source.description)
  // Every pick in the CMS must reach the page. One that stops resolving should fail here, not vanish.
  assert.deepEqual(site.featuredWork.map(item => item.title), source.featuredWork.map(item => item.title))
  for (const item of site.featuredWork) {
    assert.ok(!archives.some(entry => entry.slug === item.slug && entry.unlisted))
    // Each highlight opens a page in the archive or a link somewhere else, never both or neither.
    assert.ok(Boolean(item.category && item.category !== "Writings") !== Boolean(item.href), item.title)
    // Code repositories live in the archive, not among the highlights.
    assert.ok(!archives.some(entry => entry.slug === item.slug && entry.href?.startsWith("https://github.com/")), item.title)
    if (item.image.startsWith("/")) await access("public" + item.image)
  }
})
