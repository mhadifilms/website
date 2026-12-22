/* global document, MouseEvent, innerHeight, innerWidth, scrollY, window, clearTimeout */
import { chromium, expect, firefox, webkit } from "@playwright/test"
import { site } from "../src/content/generated.ts"

const introText = site.intro.map(phrase => phrase.text).join(" ")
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
  expect(introText).toMatch(/Hadi.*sync\. labs/)
  expect(site.description).toMatch(/innovation.*tech.*research.*creativity/i)
  const siteSchema = await page.locator('script[type="application/ld+json"]:not([data-page-jsonld])').allTextContents()
  expect(siteSchema.length).toBeGreaterThan(0)
  await page.getByRole("navigation", { name: "Sections", exact: true }).getByRole("link", { name: "Home", exact: true }).click()
  await sectionInView(page, "home")
  await expect(page.locator('script[data-page-jsonld]')).toHaveCount(0)
  expect(await page.locator('script[type="application/ld+json"]').allTextContents()).toEqual(siteSchema)

  const nav = page.getByRole("navigation", { name: "Sections", exact: true })
  // Someone who asked for less motion gets stills, and nothing advances on its own.
  await expect(page.locator(".mac-screen img")).toHaveAttribute("src", site.intro[0].media.replace(".mp4", ".jpg"))
  await expect(page.locator("video, .film-toggle")).toHaveCount(0)
  await page.locator(".phrase").nth(3).hover()
  await expect(page.locator(".mac-screen img")).toHaveAttribute("src", site.intro[3].media.replace(".mp4", ".jpg"))
  await expect(page.locator(".phrase[data-on]")).toHaveText(site.intro[3].text)
  await nav.getByRole("link", { name: "Home" }).press("ArrowRight")
  await expect(nav.getByRole("link", { name: "Work" })).toBeFocused()
  await nav.getByRole("link", { name: "Work" }).press("Enter")
  await sectionInView(page, "work")
  await expect(page).toHaveURL(`${base}/work`)
  await expect(page.locator("#work")).toBeFocused()
  // The list shows the range of the work.
  expect(site.featuredWork.length).toBe(12)
  expect(new Set(site.featuredWork.map(item => item.category)).size).toBeGreaterThanOrEqual(5)
  await expect(page.locator(".project h3")).toHaveText(site.featuredWork.map(item => item.title))
  await expect(page.locator(".project-medium")).toHaveText(site.featuredWork.map(item => item.medium))
  // Prints come out as projects are read, and each one jumps back to its project.
  const prints = page.locator(".prints button")
  await expect(prints).toHaveCount(site.featuredWork.length)
  await page.locator(".project").nth(6).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }))
  await expect(page.locator(".project[data-on] h3")).toHaveText(site.featuredWork[6].title)
  await expect(page.locator(".prints button[data-hung]")).toHaveCount(7)
  await expect(page.locator(".mac-screen img")).toHaveAttribute("src", site.featuredWork[6].clip.replace(".mp4", ".jpg"))
  await prints.nth(1).click()
  await expect(page.locator(".project[data-on] h3")).toHaveText(site.featuredWork[1].title)
  await page.locator(".project-link").filter({ hasText: "react-1" }).click()
  await expect(page.locator("h1")).toContainText("human editing tool")
  await page.goBack()
  await sectionInView(page, "work")
  await expect(page).toHaveURL(`${base}/work`)
  await page.locator(".project-link").filter({ hasText: "coglayer" }).click()
  await expect(page.locator("h1")).toHaveText("coglayer")
  await expect(page.locator(".prose-content")).toContainText("35,000 users")
  await page.goBack()
  await sectionInView(page, "work")
  await expect(page.locator(".writing-link h3")).toHaveText(site.selectedWriting.map(post => post.title))
  await expect(page.locator(".writing-link").first()).toHaveAttribute("href", site.selectedWriting[0].href)
  await expect(page.locator(".writing-link").first()).toHaveAttribute("target", "_blank")
  await nav.getByRole("link", { name: "About", exact: true }).click()
  await sectionInView(page, "about")
  await expect(page.locator(".photo-pair a").first()).toHaveAttribute("href", /spent-year-recording-everything-school-2022-23/)
  await expect(page.locator(".photo-pair a").last()).toHaveAttribute("href", /we-spent-week-exploring-tanzania/)
  await nav.locator("summary").click()
  await nav.getByRole("link", { name: "Films & Commercials" }).click()
  await expect(page.locator(".archive-library h3")).toHaveText("Films & Commercials")
  await page.getByRole("button", { name: "All folders" }).click()
  await expect(page.locator("#films-commercials")).toBeFocused()
  await nav.getByRole("link", { name: "Home" }).click()
  await page.locator(".intro-lead a").click()
  await expect(page.locator("#experience-sync-labs")).toHaveAttribute("aria-expanded", "true")
  await expect(page.locator("#experience-panel-sync-labs")).toBeInViewport()
  await expect(page.locator("#experience-sync-labs")).toContainText("Head of Innovation")
  await expect(page.locator("#experience-panel-sync-labs")).toContainText("prototype")
  await expect(page).toHaveURL(`${base}/experiences#sync-labs`)
  await page.reload()
  await expect(page.locator("#experience-panel-sync-labs")).toBeInViewport()
  await page.locator("#experience-sync-labs").click()
  await expect(page.locator("#experience-panel-sync-labs")).toBeHidden()
  await expect(page).toHaveURL(`${base}/experiences`)
  await page.goto(`${base}/archives/tools/quire/`)
  await expect(page.locator('span[lang="ar"][dir="rtl"]')).toHaveText("السلام عليكم")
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
    await expect(screen.locator("#home h1")).toHaveText("Hey, I’m Hadi.")
    await expect(screen.locator(".intro-copy")).toHaveText(introText)
    await expect(screen.locator('meta[name="description"]')).toHaveAttribute("content", site.description)
    await expect(screen.locator(".email-link")).toHaveAttribute("href", /^mailto:/)
    await screen.evaluate(() => document.fonts.ready)
    // Only the shot on screen downloads, not the whole reel.
    expect(new Set(downloads.filter(url => /\.mp4$/.test(url))).size).toBeLessThanOrEqual(2)
    expect(await screen.evaluate(() => scrollY)).toBe(0)
    for (const selector of ["#home h1", ".intro-lead", ".intro-contact", ".profile-icons a:last-child", ".film-toggle"]) {
      await expect(screen.locator(selector)).toBeInViewport({ ratio: 0.99 })
    }
    expect(await screen.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    // The paragraph plays itself until it is paused.
    await expect(screen.locator(".phrase").nth(1)).toHaveAttribute("data-on")
    await screen.getByRole("button", { name: "Pause footage" }).click()
    await expect.poll(() => screen.locator(".mac-screen video").evaluate(video => video.paused)).toBe(true)
    await screen.getByRole("button", { name: "Play footage" }).click()
    // Once the paragraph has faded, nothing invisible is left to click.
    await screen.evaluate(() => window.scrollTo({ top: innerHeight * .4, behavior: "instant" }))
    await expect(screen.locator(".email-link")).toBeHidden()
    await screen.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await expect(screen.locator(".email-link")).toBeVisible()
    await screen.locator("#work").evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }))
    await expect(screen).toHaveURL(`${base}/work`)
    await screen.reload()
    await sectionInView(screen, "work")
    await expect(screen).toHaveTitle(/Selected work/)
    await expect(screen).toHaveURL(`${base}/work`)
    // On a phone the Macintosh is pinned, and jumps have to land below it.
    if (width < 860) {
      const pin = await screen.locator(".stage").evaluate(el => {
        const probe = document.createElement("div")
        probe.style.height = "var(--pin)"
        el.append(probe)
        const { height } = probe.getBoundingClientRect()
        probe.remove()
        return height
      })
      expect(pin).toBeGreaterThan(64)
      expect(await screen.locator("#work h2").evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(pin)
      const jumped = screen.locator(".project").nth(4)
      await jumped.evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }))
      expect(await jumped.locator("h3").evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(pin)
    }
    // The pinned screen lets go before the writing starts.
    await screen.locator(".writing-picks").evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }))
    expect(await screen.evaluate(() => document.querySelector(".stage").getBoundingClientRect().bottom <= document.querySelector(".writing-picks").getBoundingClientRect().top + 1)).toBe(true)
    await expect(screen.locator(".project")).toHaveCount(site.featuredWork.length)
    // Highlights without a page here open the outside site in a new tab.
    const chaos = screen.locator('.project-link[href="https://mhadimedia.substack.com"]')
    await expect(chaos).toHaveAttribute("target", "_blank")
    await expect(screen.locator('.project-link[href*="github.com"]')).toHaveCount(0)
    // A project low on the list, so the reader returns to the same spot in the work section.
    const trailer = screen.locator('.project-link[href="/archives/tools/rowmates"]')
    await trailer.evaluate(link => link.scrollIntoView({ block: "center", behavior: "instant" }))
    const before = await trailer.evaluate(link => link.getBoundingClientRect().top)
    await trailer.click()
    await expect(screen.locator("h1")).toHaveText("rowmates")
    await screen.goBack()
    await expect(screen).toHaveURL(`${base}/work`)
    await sectionInView(screen, "work")
    await expect.poll(() => trailer.evaluate((link, y) => Math.abs(link.getBoundingClientRect().top - y), before)).toBeLessThan(3)
    await screen.goto(`${base}/work/`)
    await sectionInView(screen, "work")
    expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await screen.close()
  }
  expect(errors).toEqual([])

  const staticPage = await browser.newPage({ javaScriptEnabled: false })
  await staticPage.goto(`${base}/`)
  await expect(staticPage.locator("[data-static-portfolio] .intro-copy")).toHaveText(introText)
  // Without scripts the opening shot scrolls away and every project shows its cover.
  await expect(staticPage.locator('.stage')).toHaveCSS('position', 'static')
  await expect(staticPage.locator('.project-link img').first()).toBeVisible()
  await expect(staticPage.locator('meta[property="og:description"]')).toHaveAttribute("content", site.description)
  await expect(staticPage.locator(".email-link")).toBeInViewport()
  await staticPage.locator(".intro-lead a").click()
  await expect(staticPage.locator("#sync-labs")).toContainText("Head of Innovation")
  await staticPage.goBack()
  await staticPage.getByRole("link", { name: "Work", exact: true }).click()
  await expect(staticPage.locator("link[rel=canonical]")).toHaveAttribute("href", /^https:\/\/mhadifilms\.com\/work\/?$/)
  await expect(staticPage.locator(".project")).toHaveCount(site.featuredWork.length)
  await expect(staticPage.locator(".writing-link")).toHaveCount(3)
  await staticPage.locator('.project-link[href="/archives/miscellaneous/sync-productions/"]').click()
  await expect(staticPage.locator("h1")).toHaveText("sync. productions")
  await staticPage.close()
  console.log("PASS: portfolio, static first paint, mobile layouts, section URLs, reader return, keyboard, motion, archive, dates and schema")
} finally {
  clearTimeout(deadline)
  await browser.close()
}
