/* global document, getComputedStyle, MouseEvent, innerHeight, innerWidth, scrollY, window, clearTimeout, requestAnimationFrame */
import { chromium, expect, firefox, webkit } from "@playwright/test"
import { site } from "../src/content/generated.ts"

const story = site.story.map(piece => piece.text).join("").split("\n\n")
const prints = site.story.filter(piece => piece.image).length + 1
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

const sectionNav = page => page.getByRole("navigation", { name: "Sections", exact: true })
const scrollScreens = (page, screens) => page.evaluate(top => window.scrollTo({ top: innerHeight * top, behavior: "instant" }), screens)

async function sectionInView(page, id) {
  await expect.poll(() => page.locator(`#${id}`).evaluate(element => {
    const rect = element.getBoundingClientRect()
    return rect.top <= innerHeight / 2 && rect.bottom > innerHeight / 2
  }), { timeout: 15000 }).toBe(true)
}

async function modifierClicks(page) {
  const home = sectionNav(page).getByRole("link", { name: "Home", exact: true })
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

/** Every route and link, for someone who asked for less motion. */
async function plainPages() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", timezoneId: "America/Los_Angeles" })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  const nav = sectionNav(page)

  await page.goto(`${base}/about/`)
  await sectionInView(page, "about")
  await modifierClicks(page)
  await nav.getByRole("link", { name: "Archives", exact: true }).click()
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
  await page.getByRole("button", { name: "All folders" }).click()
  await expect(page.locator("#photography")).toBeFocused()

  await page.goto(`${base}/archives/tools/chorus/`)
  // Opened from a shared link, the title is where a screen reader starts, without a box around it.
  await expect(page.locator("h1")).toBeFocused()
  await expect(page.locator("h1")).toHaveCSS("outline-style", "none")
  await expect(page.locator('time[datetime="2026-05-16"]').first()).toHaveText("May 16, 2026")
  await expect(page.locator('script[data-page-jsonld]')).toHaveCount(1)
  const articleSchema = JSON.parse(await page.locator('script[data-page-jsonld]').textContent())
  expect(articleSchema.some(node => node["@type"] === "Article" && node.url?.replace(/\/$/, "") === "https://mhadifilms.com/archives/tools/chorus")).toBe(true)
  const siteSchema = await page.locator('script[type="application/ld+json"]:not([data-page-jsonld])').allTextContents()
  expect(siteSchema.length).toBeGreaterThan(0)
  await nav.getByRole("link", { name: "Home", exact: true }).click()
  await sectionInView(page, "home")
  await expect(page.locator('script[data-page-jsonld]')).toHaveCount(0)
  expect(await page.locator('script[type="application/ld+json"]').allTextContents()).toEqual(siteSchema)

  // The same introduction and story, all there at once, with nothing moving.
  await expect(page.locator(".opening[data-live], .untyped")).toHaveCount(0)
  await expect(page.locator(".story-scroll p")).toHaveText(story)
  await page.locator("#about").evaluate(element => element.scrollIntoView({ behavior: "instant" }))
  await expect(page.locator(".story-scroll a").first()).toHaveAttribute("href", /spent-year-recording-everything-school-2021-22/)
  await expect(page.locator(".story-wall .hung")).toHaveCount(prints)

  // The menu works while the page is still coasting. The URL changes before the page moves,
  // and a scroll in between used to put the old section back.
  await nav.getByRole("link", { name: "Experience" }).evaluate(link => {
    link.click()
    const later = window.requestAnimationFrame
    const waiting = []
    window.requestAnimationFrame = run => waiting.push(run)
    window.dispatchEvent(new window.Event("scroll"))
    window.requestAnimationFrame = later
    for (const run of waiting) run(window.performance.now())
  })
  await sectionInView(page, "experiences")
  await expect(page).toHaveURL(`${base}/experiences`)

  // Safari gives an image without a width the whole row instead of its column.
  for (const icon of await page.locator(".folder-icon").all()) expect((await icon.boundingBox()).width).toBeLessThan(50)

  await nav.getByRole("link", { name: "Home" }).press("ArrowRight")
  await expect(nav.getByRole("link", { name: "About" })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await sectionInView(page, "work")
  await expect(page).toHaveURL(`${base}/work`)
  await expect(page.locator("#work")).toBeFocused()
  await expect(page.locator("[data-moving]")).toHaveCount(0)
  await expect(page.locator(".work-item h3")).toHaveText(site.featuredWork.map(item => item.title))
  // Every project is an actual thing on a string, tied by the time anyone sees it.
  for (const item of await page.locator(".work-item").all()) expect(await item.locator("[data-hang]").count()).toBeGreaterThan(0)
  await expect(page.locator(".twine:empty")).toHaveCount(0)

  // Photos are black and white until someone reaches for one, with the mouse or by tabbing to its title.
  const photos = site.featuredWork.filter(item => ["print", "film", "booth", "grain", "photos"].includes(item.form)).map(item => item.title)
  const faded = () => page.locator(".work-item").evaluateAll(items => items
    .filter(item => [...item.querySelectorAll("img, .booth i:not(.peg)")].some(photo => getComputedStyle(photo).filter !== "none"))
    .map(item => item.querySelector("h3").textContent))
  expect(photos.length).toBeGreaterThan(2)
  await expect.poll(faded).toEqual(photos)
  await page.locator(".work-item", { hasText: photos[1] }).locator(".things").hover()
  await expect.poll(faded).toEqual(photos.toSpliced(1, 1))
  await page.locator(".work-note a").filter({ hasText: photos[2] }).focus()
  await expect.poll(faded).toEqual(photos.toSpliced(1, 2))
  await page.mouse.move(0, 0)
  await expect.poll(faded).toEqual(photos.toSpliced(2, 1))

  await page.locator(".work-note a").filter({ hasText: "react-1" }).click()
  await expect(page.locator("h1")).toContainText("human editing tool")
  await page.goBack()
  await sectionInView(page, "work")
  await expect(page).toHaveURL(`${base}/work`)
  await page.locator(".work-note a").filter({ hasText: "coglayer" }).click()
  await expect(page.locator("h1")).toHaveText("coglayer")
  await expect(page.locator(".prose-content")).toContainText("35,000 users")
  await page.goBack()
  await sectionInView(page, "work")
  // Writing opens on Substack, and so does anything else without a page here.
  await expect(page.locator(".sheet strong")).toHaveText(site.selectedWriting.map(post => post.title))
  for (const [i, post] of site.selectedWriting.entries()) {
    await expect(page.locator(".writing-wall a").nth(i)).toHaveAttribute("href", post.href)
    await expect(page.locator(".writing-wall a").nth(i)).toHaveAttribute("target", "_blank")
  }
  await expect(page.locator('.work-note a[href="https://awaiten.com"]')).toHaveAttribute("target", "_blank")
  await expect(page.locator('.work a[href*="github.com"]')).toHaveCount(0)

  await nav.getByRole("link", { name: "Home" }).click()
  await page.locator(".hero-intro a").filter({ hasText: "sync. labs" }).click()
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
}

/** The whole scroll, at one screen size. */
async function openingAt(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  const at = `${width}x${height}`
  const nav = sectionNav(page)

  // Who he is, what he does and how to reach him, before any scrolling.
  await page.goto(`${base}/`)
  await expect(page.getByRole("heading", { level: 1, name: "Hey, I’m Hadi." })).toBeVisible()
  await expect(page.locator(".hero-intro")).toHaveText(site.intro)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", site.description)
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  for (const selector of [".hero h1", ".hero-intro", ".hero .mac-screen", '.site-header a[href^="mailto:"]']) {
    await expect(page.locator(selector), `${selector} at ${at}`).toBeInViewport({ ratio: 0.99 })
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBeLessThanOrEqual(width)

  // Scrolling goes into the Macintosh, and the story types itself.
  const typed = () => page.locator(".story-scroll .typed").evaluateAll(spans => spans.map(span => span.textContent).join(""))
  await scrollScreens(page, 1.6)
  await expect(page.locator(".hero-intro")).toHaveCSS("opacity", "0")
  await expect(page.locator(".story-scroll h2")).toHaveText("Writing my story as you read it.")
  await expect.poll(async () => (await typed()).length).toBeGreaterThan(100)
  const partly = await typed()
  expect(story.join("").startsWith(partly)).toBe(true)
  expect(partly.length).toBeLessThan(story.join("").length)
  await expect(page.locator(".story-scroll p")).toHaveText(story)
  await scrollScreens(page, 3)
  await expect.poll(typed).toBe(story.join(""))
  await expect(page.locator(".story-scroll .caret")).toBeInViewport()
  await expect(page.locator(".story-wall [data-down]")).toHaveCount(prints)

  // Then the prints get pegged to the string, all of them on the screen.
  await scrollScreens(page, 3.95)
  await expect(page.locator(".story-wall [data-clipped]")).toHaveCount(prints)
  // The newest print is in color on the pile, but up here none of them stands out.
  const looks = () => page.locator(".story-wall .hung:not(:hover) .polaroid img").evaluateAll(all => new Set(all.map(img => getComputedStyle(img).filter)).size)
  await expect.poll(looks, at).toBe(1)
  expect(await page.locator(".story-wall .hung").evaluateAll(all => all.filter(el => el.offsetLeft < 0 || el.offsetLeft + el.offsetWidth > innerWidth).length), at).toBe(0)
  // A string only ever sags. If the solver goes unstable, it freezes into a zigzag.
  expect(await page.locator(".twine-cord").evaluateAll(cords => Math.max(...cords.map(cord => {
    const n = cord.getAttribute("d").match(/-?[\d.]+/g).map(Number)
    const ys = [n[1]]
    for (let i = 3; i + 2 < n.length; i += 4) ys.push(n[i])
    ys.push(n.at(-1))
    return Math.max(...ys.slice(1, -1).map((y, i) => (ys[i] + ys[i + 2]) / 2 - y))
  }))), at).toBeLessThan(2)

  // Tabbing back up reaches the end of the story, then the introduction, each where it can be read.
  const last = page.locator(".story-scroll a").last()
  await last.focus()
  await expect(last).toHaveAttribute("data-typed")
  await expect(last).toBeInViewport()
  await expect(page.locator(".story-text")).toHaveCSS("opacity", "1")
  await page.locator(".hero-intro a").last().focus()
  await expect(page.locator(".hero-intro")).toHaveCSS("opacity", "1")
  await expect(page.locator(".hero-intro")).toBeInViewport({ ratio: 0.99 })
  // And tabbing down from there reaches words that weren't typed yet.
  await last.focus()
  await expect(last).toHaveAttribute("data-typed")
  await expect(last).toBeInViewport()
  // The same goes for every link in between, and what can be read can be clicked.
  for (const link of (await page.locator(".story-scroll a").all()).reverse()) {
    await link.focus()
    await expect(link).toHaveAttribute("data-typed")
    await expect(link, at).toBeInViewport({ ratio: 0.9 })
    await link.click({ trial: true })
  }
  // So can the print on top of the pile, which stays there while the mouse is on plain words.
  await last.focus()
  await expect(page.locator(".story-wall [data-down]")).toHaveCount(prints)
  const plain = page.locator(".story-scroll span[data-run]")
  await plain.nth(await plain.count() - 2).hover()
  await expect(page.locator(".story-wall [data-lifted]")).toHaveCount(0)
  // It has to land first. A click that needs a second try scrolls the page, and scrolling is what types the story.
  const top = page.locator(".story-wall [data-new] a")
  await expect.poll(() => top.evaluate(print => print.getAnimations().length)).toBe(0)
  await top.click({ trial: true })
  await scrollScreens(page, 0)
  await nav.getByRole("link", { name: "About" }).click()
  await expect(page).toHaveURL(`${base}/about`)
  await expect(page.locator(".story-scroll .caret")).toBeInViewport()
  await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page")

  if (width === 390) {
    // On its side a phone is too short for the opening, so it becomes two plain sections and back.
    await nav.getByRole("link", { name: "Home" }).click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    for (const size of [{ width: height, height: width }, { width, height }]) {
      await page.setViewportSize(size)
      await expect(page.locator(".opening[data-live]")).toHaveCount(size.height > size.width ? 1 : 0)
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page")
      expect(new URL(page.url()).pathname).toBe("/")
    }
  }

  if (width === 1440) {
    // Things can be pulled around by the string, and letting go of one doesn't open it.
    const tape = page.locator(".cassette .shell")
    await tape.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }))
    await expect(page).toHaveURL(`${base}/work`)
    const middle = async () => {
      const box = await tape.boundingBox()
      return [box.x + box.width / 2, box.y + box.height / 2]
    }
    const [x, y] = await middle()
    const hand = [x + 90, y + 60]
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(...hand, { steps: 6 })
    await expect.poll(async () => {
      const now = await middle()
      return Math.hypot(now[0] - hand[0], now[1] - hand[1])
    }).toBeLessThan(25)
    await page.mouse.up()
    await expect(page).toHaveURL(`${base}/work`)
    // Letting go somewhere else entirely doesn't use up the next click.
    await page.mouse.move(...await middle())
    await page.mouse.down()
    await page.mouse.move(x, 4, { steps: 6 })
    await page.mouse.up()
    // It's still swinging, so no waiting for it to stop.
    await tape.click({ force: true })
    await expect(page.locator("h1")).toContainText("Podcast")
    await expect(page.locator("main[data-reading-route]")).toBeVisible()
    await page.goBack()
  }

  // Reading a project and coming back lands on the same spot.
  await page.goto(`${base}/work`)
  await sectionInView(page, "work")
  await expect(page).toHaveTitle(/Selected work/)
  const ticket = page.locator('.work-note a[href="/archives/tools/rowmates"]')
  await ticket.evaluate(link => link.scrollIntoView({ block: "center", behavior: "instant" }))
  await expect(page).toHaveURL(`${base}/work`)
  const before = await ticket.evaluate(link => link.getBoundingClientRect().top)
  await ticket.click()
  await expect(page.locator("h1")).toHaveText("rowmates")
  // Leaving while its text is still loading counts as an error in Safari.
  await expect(page.locator("main[data-reading-route]")).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(`${base}/work`)
  await sectionInView(page, "work")
  await expect.poll(() => ticket.evaluate((link, y) => Math.abs(link.getBoundingClientRect().top - y), before)).toBeLessThan(3)
  await page.reload()
  await sectionInView(page, "work")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), at).toBe(true)

  // It ends on the same Macintosh, with room for someone else's story.
  const answer = page.getByRole("textbox", { name: "Your story" })
  await answer.click()
  await answer.pressSequentially("Once upon a time")
  await expect(answer).toHaveValue("Once upon a time")
  await page.getByRole("button", { name: "Send it to me" }).click({ trial: true })
  expect(errors).toEqual([])
  await page.close()
}

/** What GitHub Pages serves before any script runs, or if none ever does. */
async function withoutScripts() {
  const page = await browser.newPage({ javaScriptEnabled: false })
  page.setDefaultTimeout(10000)
  await page.goto(`${base}/`)
  await expect(page.locator("[data-static-portfolio] .hero-intro")).toHaveText(site.intro)
  await expect(page.locator("h1")).toHaveCSS("opacity", "1")
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", site.description)
  await expect(page.locator(".story-scroll p")).toHaveText(story)
  await expect(page.locator(".polaroid img").first()).toBeVisible()
  await page.locator(".hero-intro a").filter({ hasText: "sync. labs" }).click()
  await expect(page.locator("#sync-labs")).toContainText("Head of Innovation")
  await page.goBack()
  await page.getByRole("link", { name: "Work", exact: true }).click()
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", /^https:\/\/mhadifilms\.com\/work\/?$/)
  await expect(page.locator(".work-item")).toHaveCount(site.featuredWork.length)
  await expect(page.locator(".sheet")).toHaveCount(site.selectedWriting.length)
  await page.locator('.work-note a[href="/archives/miscellaneous/sync-productions/"]').click()
  await expect(page.locator("h1")).toHaveText("sync. productions")
  await page.close()
}

try {
  await Promise.all([
    plainPages(),
    withoutScripts(),
    ...[[320, 568], [390, 844], [820, 1180], [1440, 900]].map(size => openingAt(...size)),
  ])
  console.log("PASS: opening, story, string, work, writing, reader return, keyboard, less motion, no scripts, section URLs, archive, dates and schema")
} finally {
  clearTimeout(deadline)
  await browser.close()
}
