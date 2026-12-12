/* global document, getComputedStyle, MouseEvent, innerHeight, innerWidth, scrollY, clearTimeout */
import { chromium, expect, firefox, webkit } from "@playwright/test"
import { site } from "../src/content/generated.ts"

const base = process.env.AUDIT_TEST_URL || "http://127.0.0.1:5213"
const engine = process.env.AUDIT_TEST_BROWSER || "chrome"
const browser = await ({ chrome: chromium, firefox, webkit })[engine].launch({
  channel: engine === "chrome" ? "chrome" : undefined,
  headless: true,
})
const deadline = setTimeout(() => {
  console.error("Audit regressions exceeded 120 seconds")
  process.exitCode = 1
  void browser.close()
}, 120000)

async function sectionInView(page, id) {
  await expect.poll(() => page.locator(`#${id}`).evaluate(element => {
    const rect = element.getBoundingClientRect()
    return rect.top <= innerHeight / 2 && rect.bottom > innerHeight / 2
  }), { timeout: 15000 }).toBe(true)
}

async function modifierClicks(page) {
  const home = page.getByRole("navigation", { name: "Sections", exact: true }).getByRole("link", { name: "Home", exact: true })
  for (const modifier of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) {
    const intercepted = await home.evaluate((element, key) => {
      let prevented = false
      // Observe after React handles the click, then suppress native tab/window
      // creation so the test can check every modifier in the same page.
      document.addEventListener("click", event => {
        prevented = event.defaultPrevented
        event.preventDefault()
      }, { once: true })
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, [key]: true }))
      return prevented
    }, modifier)
    expect(intercepted, `${modifier} must keep native link behavior`).toBe(false)
  }
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", timezoneId: "America/Los_Angeles" })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))

  await page.goto(`${base}/about/`)
  await sectionInView(page, "about")
  await modifierClicks(page)
  await page.getByRole("navigation", { name: "Sections", exact: true }).getByRole("link", { name: "Archives", exact: true }).click()
  await page.locator("button#tools").click()
  await page.locator('.archive-library-entry[href="/archives/tools/chorus"]').click()
  await expect(page.locator("h1")).toHaveText("chorus")
  await modifierClicks(page)
  await page.getByRole("link", { name: "Back to archives", exact: true }).click()
  await sectionInView(page, "archives")

  // A fresh request must still honor its initial category deep link.
  await page.goto(`${base}/archives/photography/`)
  await expect(page.locator(".archive-library h3")).toHaveText("Photography")
  await expect.poll(() => page.locator(".archive-library").evaluate(element => Math.abs(element.getBoundingClientRect().top - 32))).toBeLessThan(8)

  await page.goto(`${base}/archives/tools/chorus/`)
  await expect(page.locator('time[datetime="2026-05-16"]').first()).toHaveText("May 16, 2026")
  await expect(page.locator('script[data-page-jsonld]')).toHaveCount(1)
  const articleSchema = JSON.parse(await page.locator('script[data-page-jsonld]').textContent())
  expect(articleSchema.some(node => node["@type"] === "Article" && node.url?.replace(/\/$/, "") === "https://mhadifilms.com/archives/tools/chorus")).toBe(true)
  expect(site.intro).toMatch(/innovation.*tech.*research.*creativity/i)
  const siteSchema = await page.locator('script[type="application/ld+json"]:not([data-page-jsonld])').allTextContents()
  expect(siteSchema.length).toBeGreaterThan(0)
  await page.getByRole("navigation", { name: "Sections", exact: true }).getByRole("link", { name: "Home", exact: true }).click()
  await sectionInView(page, "home")
  await expect(page.locator('script[data-page-jsonld]')).toHaveCount(0)
  expect(await page.locator('script[type="application/ld+json"]').allTextContents()).toEqual(siteSchema)

  const nav = page.getByRole("navigation", { name: "Sections", exact: true })
  const photo = page.getByRole("button", { name: "Next photo" })
  const front = page.locator('.photo-print[data-depth="0"] img')
  const first = await front.getAttribute("src")
  await photo.click()
  await expect(front).not.toHaveAttribute("src", first)
  await photo.press("ArrowLeft")
  await expect(front).toHaveAttribute("src", first)
  expect(await front.evaluate(img => parseFloat(getComputedStyle(img.parentElement).transitionDuration))).toBeLessThan(0.01)
  await nav.getByRole("link", { name: "Home" }).press("ArrowRight")
  await expect(nav.getByRole("link", { name: "Work" })).toBeFocused()
  await nav.getByRole("link", { name: "Work" }).press("Enter")
  await sectionInView(page, "work")
  await expect(page).toHaveURL(`${base}/work`)
  await expect(page.locator("#work")).toBeFocused()
  await expect(page.getByRole("link", { name: /Crafting Magic.*Watch on YouTube/ })).toHaveAttribute("href", /^https:\/\/www\.youtube\.com\/watch/)
  const player = page.locator(".project video")
  await expect(player).not.toHaveAttribute("src")
  await page.getByRole("button", { name: /onegrain.*Play comparison/ }).click()
  await expect.poll(() => player.evaluate(video => video.currentTime)).toBeGreaterThan(0)
  await player.evaluate(video => video.pause())
  await page.locator(".project-link").filter({ hasText: "onegrain" }).click()
  await expect(page.locator(".native-post h1")).toBeVisible()
  await page.goBack()
  await sectionInView(page, "work")
  await expect(page).toHaveURL(`${base}/work`)
  await expect(page.locator(".project-screens img")).toHaveCount(3)
  await page.locator(".project-link").filter({ hasText: "An app a day" }).click()
  await expect(page.locator(".native-post h1")).toContainText("building an app every day")
  await page.goBack()
  await sectionInView(page, "work")
  await nav.getByRole("link", { name: "About", exact: true }).click()
  await sectionInView(page, "about")
  await nav.locator("summary").click()
  await nav.getByRole("link", { name: "Films & Commercials" }).click()
  await expect(page.locator(".archive-library h3")).toHaveText("Films & Commercials")
  await page.getByRole("button", { name: "All folders" }).click()
  await expect(page.locator("#films-commercials")).toBeFocused()
  await nav.getByRole("link", { name: "Home" }).click()
  await page.locator(".intro-current a").click()
  await expect(page.locator("#experience-sync-labs")).toHaveAttribute("aria-expanded", "true")
  await expect(page.locator("#experience-panel-sync-labs")).toBeInViewport()
  await expect(page.locator("#experience-sync-labs")).toContainText("Chief of Staff")
  await expect(page.locator("#experience-panel-sync-labs")).toContainText("prototypes")
  await expect(page).toHaveURL(`${base}/experiences#sync-labs`)
  await page.reload()
  await expect(page.locator("#experience-panel-sync-labs")).toBeInViewport()
  await page.locator("#experience-sync-labs").click()
  await expect(page.locator("#experience-panel-sync-labs")).toBeHidden()
  await expect(page).toHaveURL(`${base}/experiences`)
  await page.goto(`${base}/archives/photography/stills-from-sync-hq/`)
  await expect(page.locator('.photography-heading-meta time')).toHaveText("January 1st, 2025")
  expect(errors).toEqual([])
  await context.close()

  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1440, 900]]) {
    const screen = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 })
    screen.on("pageerror", error => errors.push(error.message))
    const downloads = []
    screen.on("request", request => downloads.push(request.url()))
    screen.setDefaultTimeout(10000)
    await screen.goto(`${base}/`)
    await expect(screen.getByRole("button", { name: "Next photo" })).toBeEnabled()
    await expect(screen.locator("#home h1")).toHaveText("Hey, I’m Hadi.")
    await expect(screen.locator(".intro-lead")).toHaveText(site.intro)
    await expect(screen.locator(".intro-current")).toHaveText(`At sync. labs, ${site.currentWork}`)
    await expect(screen.locator('meta[name="description"]')).toHaveAttribute("content", site.description)
    await expect(screen.locator(".email-link")).toHaveAttribute("href", /^mailto:/)
    await screen.evaluate(() => document.fonts.ready)
    expect(downloads.filter(url => /\/publishing\/manifest\.json|\.mp4$/.test(url))).toEqual([])
    expect(await screen.evaluate(() => scrollY)).toBe(0)
    for (const selector of ["#home h1", ".intro-lead", ".intro-current", ".intro-contact"]) {
      await expect(screen.locator(selector)).toBeInViewport({ ratio: 0.99 })
    }
    expect(await screen.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(await screen.locator(".photo-stack").evaluate(el => el.getBoundingClientRect().top < innerHeight)).toBe(true)
    if (width < 500) {
      const button = screen.locator(".photo-deck")
      const live = screen.locator("[aria-live=polite]").first()
      const touch = { identifier: 1, clientY: 220 }
      await button.dispatchEvent("touchstart", { touches: [{ ...touch, clientX: 230 }] })
      await button.dispatchEvent("touchend", { changedTouches: [{ ...touch, clientX: 70 }] })
      await expect(live).toContainText("2 of")
    }
    await screen.locator("#work").evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }))
    await expect(screen).toHaveURL(`${base}/work`)
    await screen.reload()
    await sectionInView(screen, "work")
    await expect(screen).toHaveTitle(/Selected work/)
    await expect(screen.locator(".project")).toHaveCount(4)
    await expect.poll(() => screen.locator(".project img").first().evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true)
    const quire = screen.locator('.project-link[href="/archives/tools/quire"]')
    await quire.evaluate(link => link.scrollIntoView({ block: "center", behavior: "instant" }))
    const before = await quire.evaluate(link => link.getBoundingClientRect().top)
    await quire.click()
    await expect(screen.locator("h1")).toContainText("quire")
    await expect(screen.locator('span[lang="ar"][dir="rtl"]')).toHaveText("السلام عليكم")
    await screen.goBack()
    await expect(screen).toHaveURL(`${base}/work`)
    await sectionInView(screen, "work")
    await expect.poll(() => quire.evaluate((link, y) => Math.abs(link.getBoundingClientRect().top - y), before)).toBeLessThan(3)
    await screen.goto(`${base}/work/`)
    await sectionInView(screen, "work")
    expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await screen.close()
  }
  expect(errors).toEqual([])

  const staticPage = await browser.newPage({ javaScriptEnabled: false })
  await staticPage.goto(`${base}/`)
  await expect(staticPage.locator("[data-static-portfolio] .intro-lead")).toHaveText(site.intro)
  await expect(staticPage.locator(".intro-current")).toHaveText(`At sync. labs, ${site.currentWork}`)
  await expect(staticPage.locator('meta[property="og:description"]')).toHaveAttribute("content", site.description)
  await expect(staticPage.locator(".email-link")).toBeInViewport()
  await staticPage.locator(".intro-current a").click()
  await expect(staticPage.locator("#sync-labs")).toContainText("prototypes")
  await staticPage.goBack()
  await staticPage.getByRole("link", { name: "Work", exact: true }).click()
  await expect(staticPage.locator("link[rel=canonical]")).toHaveAttribute("href", /^https:\/\/mhadifilms\.com\/work\/?$/)
  await expect(staticPage.locator(".project")).toHaveCount(4)
  await staticPage.locator('.project-link[href="/archives/tools/quire/"]').click()
  await expect(staticPage.locator("h1")).toContainText("quire")
  await staticPage.close()
  console.log("PASS: portfolio, static first paint, mobile layouts, section URLs, reader return, keyboard, motion, archive, dates and schema")
} finally {
  clearTimeout(deadline)
  await browser.close()
}
