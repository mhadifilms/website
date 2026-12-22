import { useLayoutEffect, useRef, useState } from "react"
import type { CSSProperties, ReactNode } from "react"
import { EntryLink } from "@/components/entry-link"
import { Macintosh } from "@/components/macintosh"
import { Section } from "@/components/section"
import { Cue, Peg, Twine } from "@/components/things"
import { site } from "@/content/generated"
import type { StoryPiece } from "@/content/types"
import { hang } from "@/lib/line"
import { playOpening } from "@/lib/opening"

/** Needs enough height for the story to sit inside one screen, and someone who's fine with motion. */
const LIVE = "(prefers-reduced-motion: no-preference) and (min-height: 540px)"

function Keys({ text, from = 0 }: { text: string; from?: number }) {
  return [...text].map((letter, i) => (
    <span key={i} className="key" style={{ "--n": from + i } as CSSProperties}>{letter}</span>
  ))
}

function linkedIntro(show: (index: number) => void) {
  let rest = site.intro
  const parts: ReactNode[] = []
  site.introLinks.forEach(({ text, href }, i) => {
    const [before, ...after] = rest.split(text)
    if (!after.length) return
    const reach = { onPointerEnter: () => show(i), onPointerLeave: () => show(-1), onFocus: () => show(i), onBlur: () => show(-1) }
    parts.push(before, <EntryLink key={href} item={{ href }} {...reach}>{text}</EntryLink>)
    rest = after.join(text)
  })
  return [...parts, rest]
}

function Hero() {
  const [shown, setShown] = useState(-1)
  const { portrait, introLinks } = site
  return (
    <Section id="home" label="Home" className="hero">
      <h1 aria-label="Hey, I’m Hadi.">
        <span data-hero-words="" aria-hidden="true"><Keys text="Hey, I’m" /></span>
        <span className="hero-name" data-hero-words="" aria-hidden="true"><Keys text="Hadi." from={9} /><i className="caret" /></span>
      </h1>
      <Macintosh>
        <img src={portrait.image} alt="" width="640" height="640" fetchPriority="high" />
        {introLinks.map(({ image }, i) => <img key={image} src={image} alt="" width="640" height="480" loading="lazy" data-on={shown === i || undefined} />)}
      </Macintosh>
      <div data-hero-words=""><Cue className="hero-cue">scroll to go in</Cue></div>
      <p className="hero-intro" data-hero-words="">{linkedIntro(setShown)}</p>
    </Section>
  )
}

const paragraphs = site.story.reduce<StoryPiece[][]>((all, piece) => {
  piece.text.split("\n\n").forEach((text, i) => {
    if (i) all.push([])
    if (text) all[all.length - 1].push({ ...piece, text })
  })
  return all
}, [[]])

// Each print drops when its words start being typed, so it needs to know how far in they are.
const prints = paragraphs.flat().reduce<{ length: number; list: (StoryPiece & { at: number })[] }>(({ length, list }, piece) => ({
  length: length + piece.text.length,
  list: piece.image ? [...list, { ...piece, at: length }] : list,
}), { length: 0, list: [] }).list

function Polaroid({ image, alt, caption, children }: { image: string; alt: string; caption: string; children: (print: ReactNode) => ReactNode }) {
  return (
    <span className="fly">
      {children(<><img src={image} alt={alt} width="600" height="600" loading="lazy" draggable={false} /><span className="pen">{caption}</span></>)}
    </span>
  )
}

export function Story() {
  const { portrait } = site
  return (
    <Section id="about" label="About" className="story">
      <div className="story-back" />
      <div className="story-text">
        <div className="story-scroll">
          <h2>Writing my <span>story</span> as you <b>read</b> it.</h2>
          {paragraphs.map((runs, i) => (
            <p key={i}>
              {runs.map(run => run.slug || run.href
                ? <EntryLink key={run.text} item={run} data-run="" data-print={run.slug}>{run.text}</EntryLink>
                : <span key={run.text} data-run="">{run.text}</span>)}
            </p>
          ))}
        </div>
      </div>
      <div className="story-pile" aria-hidden="true" />
      <div className="story-wall">
        <Twine />
        <span className="hung" data-hang="">
          <Peg />
          <Polaroid {...portrait}>{print => <span className="polaroid">{print}</span>}</Polaroid>
        </span>
        {prints.map(({ at, image = "", alt = "", caption = "", ...piece }) => (
          <span key={image} className="hung" data-hang="" data-at={at} data-print={piece.slug}>
            <Peg />
            <Polaroid image={image} alt={alt} caption={caption}>
              {/* The same words are a link in the story, so the keyboard doesn't stop here twice. */}
              {print => <EntryLink item={piece} className="polaroid" tabIndex={-1}>{print}</EntryLink>}
            </Polaroid>
          </span>
        ))}
      </div>
      <div className="story-glass" aria-hidden="true" />
    </Section>
  )
}

/** The introduction and the story share one long scroll. Without motion they're two plain sections. */
export function Opening() {
  const track = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = track.current!
    // The prerendered page was already typing his name, so carry on from the same letter.
    const painted = performance.getEntriesByName("first-contentful-paint")[0]
    if (painted) element.style.setProperty("--typing", `${Math.round(painted.startTime - performance.now())}ms`)
    const query = window.matchMedia(LIVE)
    const play = () => {
      if (query.matches) return playOpening(element)
      const line = hang(element.querySelector<HTMLElement>(".story-wall")!, { still: true })
      return line.stop
    }
    let stop = play()
    const change = () => { stop(); stop = play() }
    query.addEventListener("change", change)
    return () => { query.removeEventListener("change", change); stop() }
  }, [])

  return (
    <div className="opening" ref={track}>
      <i data-start="about" /><i data-landing="about" />
      <div className="opening-stage">
        <Hero />
        <Story />
      </div>
    </div>
  )
}
