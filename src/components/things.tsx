import type { CSSProperties, PointerEvent, ReactNode } from "react"
import type { WorkForm, WorkItem } from "@/content/types"

/** The string itself. It's drawn and moved by lib/line. */
export function Twine() {
  return <svg className="twine" aria-hidden="true" />
}

/** A handwritten note with an arrow. Only for the eyes, so whatever it says has to be obvious without it too. */
export function Cue({ className, children }: { className: string; children: ReactNode }) {
  return (
    <p className={`cue pen ${className}`} aria-hidden="true">
      <svg viewBox="0 0 70 44"><path d="M66 38C44 40 22 32 8 11m-5 14L8 9l15 6" /></svg>
      {children}
    </p>
  )
}

export function Peg({ at = 50 }: { at?: number }) {
  return <i className="peg" style={{ left: `${at}%` }} aria-hidden="true" />
}

function Hung({ form, wide, children }: { form: string; wide?: boolean; children: ReactNode }) {
  return <span className={`hung ${form}`} data-hang={wide ? "2" : ""}>{children}</span>
}

const photo = (src: string, width: number, height: number) =>
  <img src={src} alt="" width={width} height={height} loading="lazy" draggable={false} />

function Print({ images: [image] = [] }: WorkItem) {
  return (
    <Hung form="print" wide>
      <Peg at={13} /><Peg at={87} />
      <span className="paper">{photo(image, 1280, 853)}</span>
    </Hung>
  )
}

function Film({ title, images = [] }: WorkItem) {
  const half = Math.ceil(images.length / 2)
  return [images.slice(0, half), images.slice(half)].map((frames, strip) => frames.length > 0 && (
    <Hung key={strip} form="film">
      <Peg />
      <span className="celluloid">
        {frames.map((src, i) => <span key={src} data-frame={`${strip * half + i + 1}`}>{photo(src, 480, 270)}</span>)}
        <span className="edge-print">{title}</span>
      </span>
    </Hung>
  ))
}

// The same four faces on both strips, each starting somewhere else, so every frame can change its mind.
function Booth({ images: [image] = [] }: WorkItem) {
  const sheet = { "--sheet": `url(${image})` } as CSSProperties
  return [0, 2].map(first => (
    <Hung key={first} form="booth">
      <Peg />
      <span className="paper" style={sheet}>
        {[0, 1, 2, 3].map(i => <i key={i} style={{ "--face": (first + i) % 4 } as CSSProperties} />)}
        <span className="pen">{first ? "in post" : "fix it"}</span>
      </span>
    </Hung>
  ))
}

function follow(event: PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  const x = Math.max(4, Math.min(96, (event.clientX - box.left) / box.width * 100))
  event.currentTarget.style.setProperty("--grain", `${x}%`)
}

function Grain({ images: [image] = [] }: WorkItem) {
  return (
    <Hung form="grain">
      <Peg />
      <span className="paper">
        <span className="exposure" onPointerMove={follow}>{photo(image, 560, 700)}<i /></span>
        <span className="pen">grain</span><span className="pen">no grain</span>
      </span>
    </Hung>
  )
}

function Pass({ title, images: [image] = [] }: WorkItem) {
  return (
    <Hung form="pass">
      <svg className="lanyard" viewBox="0 0 80 132" aria-hidden="true">
        <path d="M40 96C48 62 52 30 48 4Q46-5 40-5" /><path d="M40-5Q34-5 32 4C28 30 32 62 40 96" />
        <rect x="31" y="90" width="18" height="14" rx="2" /><path className="clip" d="M40 104v7m-6 0h12v9a6 6 0 0 1-12 0z" />
      </svg>
      <span className="laminate">
        <i />
        {photo(image, 480, 480)}
        <b>Hadi</b>
        <span>Co-Founder</span>
        <small>{title}</small>
      </span>
    </Hung>
  )
}

function Cassette({ title }: WorkItem) {
  return (
    <Hung form="cassette">
      <svg className="loose-tape" viewBox="0 0 260 120" aria-hidden="true">
        <path d="M84-4C70 40 34 52 40 84c6 30 52 26 50-4C88 52 60 60 72 92c10 26 60 26 84 6 22-18 14-54-4-50-20 4-10 42 14 36 26-6 18-60 12-88" />
      </svg>
      <span className="shell">
        <span className="tape-label"><b>A</b><span className="pen">{title}</span></span>
        <span className="tape-window"><i /><i /></span>
      </span>
      <Peg />
    </Hung>
  )
}

function Slate({ title }: WorkItem) {
  const marks = [["roll", "A004"], ["scene", "A1/B1F"], ["take", "1"]]
  return (
    <Hung form="slate">
      <i className="stick" />
      <span className="board">
        <i className="stick" />
        <span className="gaffer pen">{title}</span>
        {marks.map(([name, value]) => <span key={name} className="mark"><small>{name}</small><span className="pen">{value}</span></span>)}
        <span className="mark"><small>night</small><small>mos</small></span>
      </span>
    </Hung>
  )
}

// He buys for the whole group, so they come as a strip.
function Ticket({ title, images: [image] = [] }: WorkItem) {
  return (
    <Hung form="ticket">
      <Peg />
      {["paid", "paid", "pay Hadi back"].map((note, i) => (
        <span key={i} className="fare">
          {photo(image, 640, 480)}
          <b>{title}</b>
          <small>row M, seat {7 + i}</small>
          <span className="pen">{note}</span>
        </span>
      ))}
    </Hung>
  )
}

function Floppy({ title }: WorkItem) {
  return (
    <Hung form="floppy">
      <Peg />
      <span className="disk">
        <i className="magnet" /><i className="shutter" />
        <span className="disk-label"><span className="pen">{title}</span></span>
        <i className="notch" /><i className="notch" />
      </span>
    </Hung>
  )
}

function Photos({ images = [] }: WorkItem) {
  return images.map(src => (
    <Hung key={src} form="photo">
      <Peg />
      <span className="paper">{photo(src, 560, 700)}</span>
    </Hung>
  ))
}

function Card() {
  const ages = ["Preschool", "Elementary school", "Middle school", "High school", "College"]
  return (
    <Hung form="card">
      <Peg />
      <span className="index-card">
        <span>Which age group do you want to target with your innovative educational technology solution?</span>
        {ages.map(age => (
          <small key={age}>
            <svg viewBox="0 0 20 20"><rect x="2" y="4" width="13" height="13" rx="2" />{age === "Middle school" && <path d="M4 10l5 5L18 1" pathLength="1" />}</svg>
            {age}
          </small>
        ))}
      </span>
    </Hung>
  )
}

const forms: Record<WorkForm, (item: WorkItem) => ReactNode> = {
  print: Print, film: Film, booth: Booth, grain: Grain, pass: Pass, cassette: Cassette,
  slate: Slate, ticket: Ticket, floppy: Floppy, photos: Photos, card: Card,
}

/** A project, as the thing it hangs from the string as. */
export function Thing({ item }: { item: WorkItem }) {
  const Form = forms[item.form]
  return <Form {...item} />
}
