import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import type { CSSProperties, ReactNode } from "react"
import { site } from "@/content/generated"

const intro = site.intro
const work = site.featuredWork

// Where the screen sits inside the drawing of the Macintosh, as fractions of its size.
const MAC = { ratio: 511.434 / 522.54, x: 0.4746, y: 0.266, width: 0.4329, height: 0.2976 }
const HOLD = 2600
const poster = (src: string) => src.replace(/\.mp4$/, ".jpg")

const motionQuery = "(prefers-reduced-motion: reduce)"
const watchMotion = (notify: () => void) => {
  const query = window.matchMedia(motionQuery)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}
// Pages built ahead of time show stills. Footage starts once the page is running.
const useStills = () => useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => true)

export type StageState = {
  phrase: number
  project: number
  playing: boolean
  stills: boolean
  setPlaying: (playing: boolean) => void
  pickPhrase: (index: number | null) => void
  pickProject: (index: number | null) => void
}

/**
 * One screen shared by the introduction and the work. It opens full size behind
 * the introduction. Scrolling pulls back until it is the screen of the Macintosh,
 * which then plays whichever project is being read.
 */
export function Stage({ children }: { children: (stage: StageState) => ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const rig = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stills = useStills()
  const [phrase, setPhrase] = useState(0)
  const [reading, setReading] = useState(-1)
  const [playing, setPlaying] = useState(true)
  const [pickedPhrase, pickPhrase] = useState<number | null>(null)
  const [pickedProject, pickProject] = useState<number | null>(null)

  const project = reading < 0 ? -1 : pickedProject ?? reading
  const current = pickedPhrase ?? phrase
  const media = project < 0 ? intro[current].media : work[project].clip ?? work[project].image
  const moving = !stills && media.endsWith(".mp4")
  const autoplay = playing && !stills && reading < 0 && pickedPhrase === null

  useLayoutEffect(() => {
    const theatre = root.current
    const mac = rig.current
    if (!theatre || !mac) return
    theatre.dataset.live = ""
    const page = theatre.closest<HTMLElement>(".portfolio")
    const items = [...theatre.querySelectorAll<HTMLElement>(".project")]
    let frame = 0
    const measure = () => {
      frame = 0
      const width = document.documentElement.clientWidth
      const height = window.innerHeight
      const travel = Math.min(1, Math.max(0, (window.scrollY - height * 0.2) / (height * 0.85)))
      // Someone who asked for less motion gets a cut instead of a camera move.
      const progress = window.matchMedia(motionQuery).matches ? Math.round(travel) : travel * travel * (3 - 2 * travel)
      const macWidth = mac.offsetWidth
      const macHeight = macWidth * MAC.ratio
      const full = Math.max(width / (macWidth * MAC.width), height / (macHeight * MAC.height)) * 1.01
      const scale = full ** (1 - progress)
      const away = (scale - 1) / (full - 1)
      const set = (name: string, value: string) => theatre.style.setProperty(name, value)
      set("--zoom", scale.toFixed(4))
      set("--pan-x", `${((width / 2 - mac.offsetLeft - macWidth * MAC.x) * away).toFixed(1)}px`)
      set("--pan-y", `${((height / 2 - mac.offsetTop - macHeight * MAC.y) * away).toFixed(1)}px`)
      set("--pull", progress.toFixed(4))
      const leave = Math.min(1, Math.max(0, (window.scrollY / height - 0.04) / 0.26))
      set("--leave", leave.toFixed(3))
      page?.toggleAttribute("data-intro-gone", leave === 1)
      set("--slot-x", `${mac.offsetLeft + macWidth * 0.56}px`)
      set("--slot-y", `${mac.offsetTop + macHeight * 0.58}px`)
      page?.toggleAttribute("data-film", progress < 0.35)
      const line = height * 0.52
      setReading(progress < 1 ? -1 : Math.max(0, items.filter(item => item.getBoundingClientRect().top <= line).length - 1))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      page?.removeAttribute("data-film")
      page?.removeAttribute("data-intro-gone")
    }
  }, [])

  // The paragraph plays itself, one phrase at a time.
  useEffect(() => {
    if (!autoplay) return
    const next = (phrase + 1) % intro.length
    new Image().src = poster(intro[next].media)
    const timer = setTimeout(() => setPhrase(next), phrase === intro.length - 1 ? HOLD * 1.8 : HOLD)
    return () => clearTimeout(timer)
  }, [autoplay, phrase])

  useEffect(() => {
    const element = video.current
    if (!element) return
    if (playing) void element.play().catch(() => {})
    else element.pause()
  }, [playing, media, moving])

  useEffect(() => {
    if (reading >= 0) work.slice(reading + 1, reading + 3).forEach(item => { new Image().src = poster(item.clip ?? item.image) })
  }, [reading])

  return (
    <div className="theatre" ref={root} data-picked={pickedPhrase !== null || undefined}>
      <div className="stage-track"><div className="stage">
        <div className="mac-rig" ref={rig} aria-hidden="true">
          <img className="mac" src="/media/macintosh.webp" alt="" width="1831" height="1789" draggable={false} />
          <div className="mac-screen">
            {moving
              ? <video key={media} ref={video} src={media} poster={poster(media)} muted loop playsInline autoPlay preload="auto" />
              : <img key={media} src={poster(media)} alt="" fetchPriority="high" />}
          </div>
        </div>
        <div className="prints" role="group" aria-label="Jump to a project">
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 1Q50 11 100 1" vectorEffect="non-scaling-stroke" />
          </svg>
          {work.map((item, i) => (
            <button key={item.title} type="button" aria-label={item.title} title={item.title}
              data-hung={i <= reading || undefined} aria-current={i === project || undefined}
              style={{ "--i": i, "--sag": (4 * (i + 0.5) / work.length * (1 - (i + 0.5) / work.length)).toFixed(3) } as CSSProperties}
              onClick={() => {
                const target = root.current?.querySelectorAll<HTMLElement>(".project")[i]
                target?.scrollIntoView({ block: "start", behavior: stills ? "instant" : "smooth" })
                target?.querySelector("a")?.focus({ preventScroll: true })
              }}>
              <img src={item.image} alt="" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      </div></div>
      {children({ phrase: current, project, playing, stills, setPlaying, pickPhrase, pickProject })}
    </div>
  )
}
