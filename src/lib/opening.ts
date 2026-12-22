import { hang, restingSpot } from "./line"

/**
 * The opening, as one long scroll: into the Macintosh, through the story, and out
 * onto the string. All of it is driven from here, in screen heights scrolled.
 */
const ZOOM = [0, 0.9]
const TYPE = [0.74, 2.95]
const EXIT = [3.1, 3.9]

/** How each print lands on the pile, as a share of its own width and in degrees. */
const PILE = [
  [0, 0, -3], [-0.09, 0.05, 5], [0.1, -0.03, -6], [-0.04, 0.03, 3], [0.07, 0.06, 8],
  [-0.1, -0.02, -7], [0.03, 0.04, 2], [0.09, 0, -4], [-0.02, 0.02, 4],
]

const between = (value: number, [from, to]: number[]) => Math.max(0, Math.min(1, (value - from) / (to - from)))
const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const grow = (a: number, b: number, t: number) => a * (b / a) ** t

function typewriter(story: HTMLElement) {
  const runs = [...story.querySelectorAll<HTMLElement>("[data-run]")].map(element => ({ element, text: element.textContent ?? "" }))
  let total = 0
  const starts = runs.map(({ text }) => (total += text.length) - text.length)
  const caret = document.createElement("i")
  caret.className = "caret"
  // The rest of each run stays in the page, unseen, so the lines never reflow
  // and a screen reader gets the whole story at once.
  const parts = runs.map(({ element, text }) => {
    const typed = document.createElement("span")
    typed.className = "typed"
    const rest = document.createElement("span")
    rest.className = "untyped"
    rest.textContent = text
    element.replaceChildren(typed, rest)
    return { typed, rest }
  })
  let shown = -1
  const show = (count: number) => {
    if (count === shown) return
    shown = count
    runs.forEach(({ element, text }, i) => {
      const here = Math.max(0, Math.min(text.length, count - starts[i]))
      const { typed, rest } = parts[i]
      if (typed.textContent!.length !== here) {
        typed.textContent = text.slice(0, here)
        rest.textContent = text.slice(here)
        element.toggleAttribute("data-typed", here === text.length)
      }
      const next = count >= starts[i] && (count < starts[i] + text.length || i === runs.length - 1)
      if (next && caret.previousSibling !== typed) typed.after(caret)
    })
  }
  return {
    total, starts, runs, caret, show,
    restore() {
      caret.remove()
      runs.forEach(({ element, text }) => {
        element.replaceChildren(text)
        element.removeAttribute("data-typed")
      })
    },
  }
}

export function playOpening(track: HTMLElement) {
  const find = (selector: string) => track.querySelector<HTMLElement>(selector)!
  const stage = find(".opening-stage")
  const hero = find(".hero")
  const mac = find(".hero .mac")
  const picture = find(".hero .mac-screen")
  const words = track.querySelectorAll<HTMLElement>("[data-hero-words]")
  const story = find(".story")
  const back = find(".story-back")
  const glass = find(".story-glass")
  const text = find(".story-text")
  const scroller = find(".story-scroll")
  const pile = find(".story-pile")
  const wall = find(".story-wall")
  const twine = wall.querySelector<SVGSVGElement>(".twine")!
  const prints = [...wall.querySelectorAll<HTMLElement>("[data-hang]")]
  const flights = prints.map(print => print.querySelector<HTMLElement>(".fly")!)

  track.dataset.live = ""
  const typed = typewriter(scroller)
  const flash = typed.runs.map(({ text }) => text).join("").indexOf("paparazzi")

  let W = 0
  let H = 0
  let top = 0
  let full = 1
  let line = 0
  let room = 0
  let corner = { x: 0, y: 0 }
  let screen = { x: 0, y: 0, w: 1, h: 1 }
  let stack = { x: 0, y: 0, size: 1 }
  let spots: { x: number; y: number; size: number; tall: number; photo: number; inset: number }[] = []

  const measure = () => {
    mac.style.transform = ""
    const frame = stage.getBoundingClientRect()
    const box = picture.getBoundingClientRect()
    W = frame.width
    H = frame.height
    top = track.getBoundingClientRect().top + window.scrollY
    screen = { x: box.left + box.width / 2 - frame.left, y: box.top + box.height / 2 - frame.top, w: box.width, h: box.height }
    full = Math.max(W / screen.w, H / screen.h) * 1.03
    const deck = pile.getBoundingClientRect()
    stack = { x: deck.left + deck.width / 2 - frame.left, y: deck.top + deck.height / 2 - frame.top, size: deck.width }
    spots = prints.map(print => {
      const photo = print.querySelector("img")!
      return {
        ...restingSpot(print, stage), size: print.offsetWidth, tall: print.offsetHeight,
        photo: photo.offsetWidth, inset: photo.offsetTop,
      }
    })
    // With several strings the picture closes onto the middle one.
    const levels = [...new Set(spots.map(spot => Math.round(spot.y)))]
    line = levels[levels.length >> 1]
    room = text.clientHeight
    corner = { x: text.offsetLeft, y: text.offsetTop }
  }

  let progress = 0
  let count = 0
  let exit = 0
  let frame = 0
  let seen = -1

  // Only what hangs on the string can swing, so it stays still until the exit.
  measure()
  const string = hang(wall, { when: () => exit > 0.2 })

  const drop = () => {
    let newest = -1
    prints.forEach((print, i) => {
      const at = Number(print.dataset.at)
      const down = i === 0 || count > at
      print.toggleAttribute("data-down", down)
      if (down) newest = i
    })
    prints.forEach((print, i) => print.toggleAttribute("data-new", i === newest))
    if (flash >= 0) story.toggleAttribute("data-flash", count >= flash + 4 && count < flash + 60)
  }

  const paint = () => {
    const t = between(progress, ZOOM)
    const scale = full ** smooth(t)
    const away = (scale - 1) / (full - 1)
    const x = mix(screen.x, W / 2, away)
    const y = mix(screen.y, H / 2, away)
    const w = screen.w * scale
    const h = screen.h * scale
    mac.style.transform = `translate(${x - screen.x}px,${y - screen.y}px) scale(${scale})`
    mac.style.visibility = t < 1 ? "" : "hidden"
    // Once the print pulls away from it, this picture would show as a sliver around the glass.
    picture.toggleAttribute("data-covered", t > 0.3)
    for (const word of words) {
      word.style.opacity = `${1 - between(t, [0.06, 0.42])}`
      word.style.pointerEvents = t > 0.42 ? "none" : ""
    }
    story.toggleAttribute("data-on", t > 0.004)
    story.style.clipPath = t < 1
      ? `inset(${y - h / 2}px ${W - x - w / 2}px ${H - y - h / 2}px ${x - w / 2}px round ${w * 0.017}px)`
      : ""

    // The words and the first print are on the glass, so they come closer with it.
    const near = scale / full
    const onGlass = (px: number, py: number) => ({ x: x + (px - W / 2) * near, y: y + (py - H / 2) * near })
    const start = onGlass(corner.x, corner.y)
    text.style.transform = t < 1 ? `translate(${start.x - corner.x}px,${start.y - corner.y}px) scale(${near})` : ""

    // The tube switches off: the picture closes to a bright line, and the line is the string.
    exit = between(progress, EXIT)
    const shut = between(exit, [0.04, 0.5]) ** 2.2
    const closed = shut > 0 ? `inset(${(line - 1) * shut}px 0 ${(H - line - 1.5) * shut}px)` : ""
    back.style.clipPath = glass.style.clipPath = closed
    back.style.opacity = `${1 - between(exit, [0.54, 0.7])}`
    glass.style.opacity = `${1 - between(exit, [0.3, 0.5])}`
    twine.style.opacity = `${between(exit, [0.48, 0.58])}`
    text.style.opacity = `${1 - between(exit, [0.02, 0.2])}`
    text.style.pointerEvents = exit > 0.2 ? "none" : ""

    prints.forEach((print, i) => {
      const spot = spots[i]
      const [px, py, lean] = PILE[i % PILE.length]
      const landed = smooth(between(exit, [0.1 + i * 0.045, 0.52 + i * 0.045]))
      let size = stack.size / spot.size
      let cx = stack.x + px * stack.size
      let cy = stack.y + py * stack.size
      let turn = lean
      if (!i && t < 1) {
        // This one starts out as the picture on the Macintosh. Pulling back shows it was a print all along.
        const held = 1 - smooth(between(t, [0.3, 0.92]))
        const cover = w / spot.photo
        const place = onGlass(cx, cy)
        size = grow(size * near, cover, held)
        // Its face, rather than the middle of the print, sits in the middle of the screen.
        const middle = (spot.tall / 2 - spot.inset - spot.photo * 0.405) * size
        cx = mix(place.x, x, held)
        cy = mix(place.y, y + middle, held)
        turn = mix(turn, 0, held)
      }
      size = grow(size, 1, landed)
      const dx = mix(cx, spot.x, landed) - spot.x
      const dy = mix(cy, spot.y + spot.tall / 2, landed) - spot.y - spot.tall / 2 - Math.sin(landed * Math.PI) * H * 0.05
      flights[i].style.transform = landed < 1 ? `translate(${dx}px,${dy}px) rotate(${mix(turn, 0, landed)}deg) scale(${size})` : ""
      const clipped = landed > 0.985
      if (clipped !== print.hasAttribute("data-clipped")) {
        print.toggleAttribute("data-clipped", clipped)
        if (clipped) string.kick(print, i % 2 ? 0.02 : -0.02)
      }
    })
  }

  const type = () => {
    typed.show(count)
    // On a small screen the story runs past the bottom, so it scrolls like a terminal.
    const end = typed.caret.offsetTop + typed.caret.offsetHeight * 1.4
    scroller.style.transform = `translateY(${-Math.max(0, Math.round(end - room))}px)`
    drop()
  }

  const look = () => {
    progress = (window.scrollY - top) / H
    if (progress !== seen) {
      seen = progress
      paint()
    }
    return Math.round(typed.total * between(progress, TYPE))
  }
  const tick = () => {
    frame = 0
    const target = look()
    if (count !== target) {
      const gap = target - count
      count += Math.sign(gap) * Math.ceil(Math.abs(gap) * 0.16)
      type()
      frame = requestAnimationFrame(tick)
    }
  }
  const schedule = () => { frame ||= requestAnimationFrame(tick) }
  const refresh = () => {
    seen = -1
    measure()
    type()
    schedule()
  }

  // The introduction and the story share one screen, so tabbing to a link in either
  // goes to the moment that link is on it.
  const reveal = (event: FocusEvent) => {
    const link = event.target as HTMLElement
    if (!link.matches(":focus-visible")) return
    const run = typed.runs.findIndex(({ element }) => element === link)
    let when = [0, 0.05]
    let gone = false
    if (run >= 0) {
      const end = typed.starts[run] + typed.runs[run].text.length + 12
      when = [mix(TYPE[0], TYPE[1], Math.min(1, end / typed.total)), EXIT[0]]
      // On a small screen it may have scrolled off the top of the story since.
      gone = link.getBoundingClientRect().top < text.getBoundingClientRect().top + 20
    } else if (!hero.contains(link)) return
    const here = (window.scrollY - top) / H
    if (here >= when[0] && here <= when[1] && !gone) return
    window.scrollTo({ top: top + when[0] * H, behavior: "instant" })
    // Catch up right away, or Safari goes looking for the link where it was before.
    count = look()
    type()
  }
  const lift = (event: Event) => {
    const slug = (event.target as Element).closest?.<HTMLElement>("[data-run][data-print]")?.dataset.print
    prints.forEach(print => print.toggleAttribute("data-lifted", event.type !== "pointerout" && !!slug && print.dataset.print === slug))
  }

  type()
  tick()
  const resize = new ResizeObserver(refresh)
  resize.observe(stage)
  resize.observe(text)
  void document.fonts?.ready.then(refresh)
  window.addEventListener("scroll", schedule, { passive: true })
  track.addEventListener("focusin", reveal)
  scroller.addEventListener("pointerover", lift)
  scroller.addEventListener("pointerout", lift)

  return () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    string.stop()
    typed.restore()
    window.removeEventListener("scroll", schedule)
    track.removeEventListener("focusin", reveal)
    scroller.removeEventListener("pointerover", lift)
    scroller.removeEventListener("pointerout", lift)
    delete track.dataset.live
    picture.removeAttribute("data-covered")
    for (const element of track.querySelectorAll<HTMLElement>("[style]")) {
      for (const property of ["transform", "opacity", "visibility", "pointer-events", "clip-path"]) element.style.removeProperty(property)
    }
  }
}
