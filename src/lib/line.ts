/**
 * The string. Everything marked data-hang inside a wall hangs from it, one string
 * per row, however the rows happen to wrap. The string is a chain of knots and each
 * thing on it is a pendulum, so pulling on one moves the rest of its row.
 * A wide thing can hang from two pegs with data-hang="2".
 */
type Knot = { x: number; y: number; px: number; py: number; give: number }
type Hung = {
  el: HTMLElement; knot: Knot; mate?: Knot
  x: number; y: number; width: number; height: number
  /** How far sideways it can go before it runs into whatever hangs next to it. */
  room: number
  reach: number; turn: number; last: number; speed: number; sway: number
}
type Row = {
  knots: Knot[]; gaps: number[]; hung: Hung[]; paths: SVGPathElement[]
  /** How hard the two ends are pulled right now, and how hard they are when nothing's moving. */
  load: number[]; rest?: number[]
}
type Link = { nx: number; ny: number; off: number; sum: number; error: number; pull: number }
type Grab = { hung: Hung; row: Row; x: number; y: number; gx: number; gy: number; fromX: number; fromY: number }

export type Line = {
  /** Nudge one thing, as if it had just been clipped on. */
  kick: (el: HTMLElement, spin: number) => void
  stop: () => void
}

// The string is so light that it needs small steps. At 60 a second it shivers itself into a zigzag,
// and so does anything much lighter than LIGHT.
const STEP = 1000 / 180
const LIGHT = 1.5
/** Air. Something pulled hard swings for about five seconds. */
const DRAG = 0.99
const PULL = 0.139
const SLACK = 0.039
const STRETCH = 0.004
/** The string runs on past both sides of the screen, so a pull draws some of it in instead of snapping it taut. */
const SPARE = 20
const SPACING = 60
/** How firmly a hand holds on to something, per step, and how far ahead of it the hand can get before it slips. */
const HOLD = 0.12
const SLIP = 50
/** Nothing goes further up or down than this, or moves faster than this in a step. */
const DROP = 240
const FAST = 10
/** Where the two pegs go on a wide thing, from its middle, as a share of its width. */
const PEGS = 0.37

const within = (value: number, most: number) => Math.max(-most, Math.min(most, value))

/** The top middle of an element inside a parent, before anything has swung. */
export function restingSpot(el: HTMLElement, parent: HTMLElement) {
  let x = el.offsetWidth / 2
  let y = 0
  for (let node: HTMLElement | null = el; node && node !== parent; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft
    y += node.offsetTop
  }
  return { x, y }
}

/**
 * Keeps every stretch of string its own length. Each link only touches its
 * neighbours, so one pass there and one back solves the whole string at once.
 */
function tighten(row: Row) {
  const { knots, gaps, rest } = row
  const links: Link[] = []
  gaps.forEach((gap, i) => {
    const a = knots[i]
    const b = knots[i + 1]
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = (b.x - a.x) / far
    const ny = (b.y - a.y) / far
    const before = links[i - 1]
    const off = before ? -a.give * (nx * before.nx + ny * before.ny) : 0
    const share = before ? off / before.sum : 0
    const end = i === 0 ? 0 : i === gaps.length - 1 ? 1 : -1
    const spare = rest && end >= 0 ? SPARE : 0
    links.push({
      nx, ny, off, pull: 0,
      sum: a.give + b.give + STRETCH + spare - share * off,
      error: far - gap + (spare && spare * rest![end]) - (before ? share * before.error : 0),
    })
  })
  for (let i = links.length - 1; i >= 0; i--) {
    const link = links[i]
    const after = links[i + 1]
    link.pull = (link.error - (after ? after.off * after.pull : 0)) / link.sum
    const a = knots[i]
    const b = knots[i + 1]
    a.x += link.nx * link.pull * a.give
    a.y += link.ny * link.pull * a.give
    b.x -= link.nx * link.pull * b.give
    b.y -= link.ny * link.pull * b.give
  }
  row.load = [links[0].pull, links[links.length - 1].pull]
}

function step(row: Row, drag: number, grab?: Grab) {
  const { knots } = row
  for (const knot of knots) {
    if (!knot.give) continue
    // A hand is steadier than a string.
    const keep = grab && (knot === grab.hung.knot || knot === grab.hung.mate) ? 0.6 : drag
    const vx = within((knot.x - knot.px) * keep, FAST)
    const vy = within((knot.y - knot.py) * keep, FAST)
    knot.px = knot.x
    knot.py = knot.y
    knot.x += vx
    knot.y += vy + SLACK
  }
  if (grab) {
    const { hung, x, y, gx, gy } = grab
    const { knot, mate } = hung
    const cos = Math.cos(hung.turn)
    const sin = Math.sin(hung.turn)
    const rx = gx * cos - gy * sin
    const ry = gx * sin + gy * cos
    const ex = hung.x + within(x - rx - hung.x, hung.room) - (mate ? (knot.x + mate.x) / 2 : knot.x)
    const ey = hung.y + within(y - ry - hung.y, DROP) - (mate ? (knot.y + mate.y) / 2 : knot.y)
    const hold = HOLD * Math.min(1, SLIP / (Math.hypot(ex, ey) || 1))
    if (mate) {
      // Whichever peg is nearer to the hand takes more of the pull.
      const side = within(gx / (hung.width * PEGS), 1) / 2
      knot.x += ex * hold
      mate.x += ex * hold
      knot.y += ey * 2 * hold * (0.5 - side)
      mate.y += ey * 2 * hold * (0.5 + side)
    } else {
      hung.turn += hold * (rx * ey - ry * ex) / Math.max(rx * rx + ry * ry, 1600)
      knot.x += ex * hold
      knot.y += ey * hold
    }
  }
  tighten(row)
  let energy = 0
  for (const hung of row.hung) {
    const { knot, mate } = hung
    const speed = knot.x - knot.px
    if (mate) {
      hung.turn = Math.atan2(mate.y - knot.y, mate.x - knot.x)
      energy = Math.max(energy, Math.abs(mate.x - mate.px), Math.abs(mate.y - mate.py))
    } else {
      const jolt = within(speed - hung.speed, 0.45)
      const spin = (hung.turn - hung.last) * DRAG
      hung.last = hung.turn
      hung.turn = within(hung.turn + spin + (jolt * Math.cos(hung.turn) - PULL * Math.sin(hung.turn)) / hung.reach, 1.2)
      energy = Math.max(energy, Math.abs(spin) * hung.reach)
    }
    hung.speed = speed
    energy = Math.max(energy, Math.abs(speed), Math.abs(knot.y - knot.py))
  }
  return energy
}

function draw(row: Row) {
  const { knots } = row
  let path = `M${knots[0].x.toFixed(1)} ${knots[0].y.toFixed(1)}`
  for (let i = 1; i < knots.length - 1; i++) {
    const { x, y } = knots[i]
    const next = knots[i + 1]
    path += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + next.x) / 2).toFixed(1)} ${((y + next.y) / 2).toFixed(1)}`
  }
  const end = knots[knots.length - 1]
  path += `L${end.x.toFixed(1)} ${end.y.toFixed(1)}`
  for (const element of row.paths) element.setAttribute("d", path)
  for (const { el, knot, mate, x, y, turn } of row.hung) {
    const dx = (mate ? (knot.x + mate.x) / 2 : knot.x) - x
    const dy = (mate ? (knot.y + mate.y) / 2 : knot.y) - y
    el.style.transform = `translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) rotate(${turn.toFixed(4)}rad)`
  }
}

type Options = {
  /** Draw it once and leave it, for people who asked for less motion. */
  still?: boolean
  /** Whether it can be set moving right now. */
  when?: () => boolean
}

export function hang(wall: HTMLElement, { still = false, when = () => true }: Options = {}): Line {
  const twine = wall.querySelector<SVGSVGElement>(".twine")!
  let rows: Row[] = []
  let frame = 0
  let clock = 0
  let calm = 0
  let near = false
  let grab: Grab | undefined
  let dragged = false

  const measure = () => {
    const box = wall.getBoundingClientRect()
    const left = -box.left - 40
    const right = document.documentElement.clientWidth - box.left + 40
    const groups: { el: HTMLElement; x: number; y: number; width: number; height: number }[][] = []
    for (const el of wall.querySelectorAll<HTMLElement>("[data-hang]")) {
      if (!el.offsetWidth) continue
      const spot = { el, ...restingSpot(el, wall), width: el.offsetWidth, height: el.offsetHeight }
      const row = groups.at(-1)
      if (row && Math.abs(row[0].y - spot.y) < 6) row.push(spot)
      else groups.push([spot])
    }
    twine.replaceChildren()
    rows = groups.map((group, index) => {
      group.sort((a, b) => a.x - b.x)
      const level = group[0].y
      const rise = Math.min(46, 12 + (right - left) * 0.02)
      const slope = index % 2 ? 7 : -7
      const height = (x: number) => {
        const across = (x - left) / (right - left) * 2 - 1
        return level - rise * across * across + slope * across
      }
      const knots: Knot[] = []
      const hung: Hung[] = []
      const tie = (x: number, give: number) => {
        const knot = { x, y: height(x), px: x, py: height(x), give }
        knots.push(knot)
        return knot
      }
      let from = left
      const tieTo = (x: number, give: number) => {
        const count = Math.max(1, Math.ceil((x - from) / SPACING))
        for (let n = 1; n < count; n++) tie(from + (x - from) * n / count, LIGHT)
        from = x
        return tie(x, give)
      }
      tie(left, 0)
      group.forEach((spot, n) => {
        // Bigger things weigh more, so they sag further and are harder to move.
        const { el, x, width } = spot
        const room = 0.7 * Math.min(x - (group[n - 1]?.x ?? left), (group[n + 1]?.x ?? right) - x)
        const weight = Math.min(2.4, width * spot.height / 32000)
        const pair = el.dataset.hang === "2"
        const knot = tieTo(pair ? x - width * PEGS : x, 1 / (1 + weight * (pair ? 0.5 : 1)))
        hung.push({
          ...spot, room, knot, mate: pair ? tieTo(x + width * PEGS, knot.give) : undefined,
          reach: Math.max(70, spot.height * 0.62), turn: 0, last: 0, speed: 0,
          sway: ((n + index) % 2 ? 1 : -1) * (0.7 + (n * 7 % 5) * 0.12),
        })
      })
      tieTo(right, 0)
      const gaps = knots.slice(1).map((knot, i) => Math.hypot(knot.x - knots[i].x, knot.y - knots[i].y))
      const paths = ["twine-shade", "twine-cord", "twine-twist"].map(name => {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
        path.setAttribute("class", name)
        twine.append(path)
        return path
      })
      const row: Row = { knots, gaps, hung, paths, load: [] }
      // Let it find its own shape before anyone sees it.
      for (let n = 0, energy = 1; n < 120 || (energy > 0.0005 && n < 2400); n++) energy = step(row, 0.96)
      row.rest = row.load
      const low = Math.max(...hung.map(({ knot, mate }) => Math.max(knot.y, mate?.y ?? 0))) - level
      for (const knot of knots) {
        knot.y = knot.py = knot.y - low
        knot.px = knot.x
      }
      for (const item of hung) if (!item.mate) item.turn = item.last = item.speed = 0
      draw(row)
      return row
    })
  }

  const tick = (now: number) => {
    // Everything has left the string, so it goes straight back to rest instead of swinging them somewhere else.
    if (!when()) {
      rest()
      measure()
      return
    }
    frame = requestAnimationFrame(tick)
    let due = Math.min(12, Math.floor((now - clock) / STEP))
    if (due < 1) return
    clock = Math.max(clock + due * STEP, now - STEP)
    let energy = 0
    for (; due > 0; due--) {
      energy = 0
      for (const row of rows) energy = Math.max(energy, step(row, DRAG, grab?.row === row ? grab : undefined))
    }
    rows.forEach(draw)
    calm = energy < 0.01 && !grab ? calm + 1 : 0
    if (calm > 30) rest()
  }
  const rest = () => {
    cancelAnimationFrame(frame)
    frame = 0
    delete wall.dataset.moving
  }
  const wake = () => {
    calm = 0
    if (frame || still || !near || !when()) return
    clock = performance.now()
    wall.dataset.moving = ""
    frame = requestAnimationFrame(tick)
  }

  const hungAt = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.("[data-hang]")
    for (const row of rows) {
      const hung = row.hung.find(item => item.el === el)
      if (hung) return { row, hung }
    }
  }
  const place = (event: PointerEvent) => {
    const box = wall.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  const press = (event: PointerEvent) => {
    dragged = false
    if (event.pointerType === "touch" || event.button || !when()) return
    const found = hungAt(event.target)
    if (!found) return
    const at = place(event)
    const { knot, mate, turn } = found.hung
    const cos = Math.cos(-turn)
    const sin = Math.sin(-turn)
    const dx = at.x - (mate ? (knot.x + mate.x) / 2 : knot.x)
    const dy = at.y - (mate ? (knot.y + mate.y) / 2 : knot.y)
    grab = { ...found, ...at, gx: dx * cos - dy * sin, gy: dx * sin + dy * cos, fromX: event.clientX, fromY: event.clientY }
  }
  const move = (event: PointerEvent) => {
    // A press that opened a menu never says it ended.
    if (grab && !event.buttons) release()
    if (grab) {
      Object.assign(grab, place(event))
      if (!dragged && Math.hypot(event.clientX - grab.fromX, event.clientY - grab.fromY) > 5) {
        dragged = true
        wall.dataset.dragging = ""
        wall.querySelector("[data-held]")?.removeAttribute("data-held")
        grab.hung.el.dataset.held = ""
      }
      wake()
      return
    }
    // Brushing past something sets it swinging, more so near the bottom.
    if (event.pointerType === "touch" || !wall.contains(event.target as Node)) return
    const found = hungAt(event.target)
    if (!found) return
    const { hung } = found
    const push = within(event.movementX, 24)
    if (hung.mate) hung.mate.py += push * 0.0013
    else hung.last += push * within((place(event).y - hung.knot.y) / hung.height, 1) * 3e-5
    wake()
  }
  const release = () => {
    if (!grab) return
    grab = undefined
    delete wall.dataset.dragging
    wake()
    setTimeout(() => { dragged = false })
  }
  // A drag ends in a click on whatever was dragged. That one isn't meant.
  const click = (event: MouseEvent) => {
    if (!dragged) return
    event.preventDefault()
    event.stopPropagation()
  }
  const noDrag = (event: Event) => event.preventDefault()

  let top = window.scrollY
  const breeze = () => {
    const moved = within(window.scrollY - top, 70)
    top = window.scrollY
    if (!near || !moved || !when()) return
    for (const row of rows) for (const hung of row.hung) hung.last -= moved * hung.sway * 2.3e-6
    wake()
  }

  measure()
  const resize = new ResizeObserver(measure)
  resize.observe(wall)
  const watch = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting
    if (!near) rest()
  }, { rootMargin: "80px" })
  if (!still) {
    watch.observe(wall)
    wall.addEventListener("pointerdown", press)
    wall.addEventListener("click", click, true)
    wall.addEventListener("dragstart", noDrag)
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("pointerup", release)
    window.addEventListener("pointercancel", release)
    window.addEventListener("scroll", breeze, { passive: true })
  }

  return {
    kick(el, spin) {
      const found = hungAt(el)
      if (!found) return
      found.hung.last = found.hung.turn - spin / 3
      found.hung.knot.py -= Math.abs(spin) * 30
      wake()
    },
    stop() {
      rest()
      resize.disconnect()
      watch.disconnect()
      wall.removeEventListener("pointerdown", press)
      wall.removeEventListener("click", click, true)
      wall.removeEventListener("dragstart", noDrag)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", release)
      window.removeEventListener("pointercancel", release)
      window.removeEventListener("scroll", breeze)
    },
  }
}
