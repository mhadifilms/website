import { ArrowUpRight, Pause, Play } from "lucide-react"
import { Link } from "react-router-dom"
import { Section } from "@/components/section"
import { SocialLinks } from "@/components/social-links"
import type { StageState } from "@/components/stage"
import { site } from "@/content/generated"

function linked(text: string) {
  return text.split(/(sync\. labs)/).map((part, i) =>
    part === "sync. labs" ? <Link key={i} to="/experiences#sync-labs">{part}</Link> : part)
}

// The introduction is a plain paragraph. Each phrase has its own shot, and the
// phrase whose shot is on screen is the one that's highlighted.
export function HomeSection({ stage }: { stage: StageState }) {
  const [hello, ...phrases] = site.intro
  const phrase = (index: number) => ({
    className: "phrase",
    "data-on": stage.phrase === index || undefined,
    onPointerEnter: () => stage.pickPhrase(index),
    onPointerLeave: () => stage.pickPhrase(null),
  })
  return (
    <Section id="home" label="Home" className="intro">
      <div className="intro-frame portfolio-width">
        <div className="intro-copy">
          <h1><span {...phrase(0)}>{hello.text}</span></h1>{" "}
          <p className="intro-lead">
            {phrases.map((item, i) => (
              <span key={item.text}><span {...phrase(i + 1)}>{linked(item.text)}</span>{i < phrases.length - 1 && " "}</span>
            ))}
          </p>
        </div>
        <div className="intro-contact">
          <a href={`mailto:${site.email}`} className="email-link">
            Get in touch <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
          </a>
          <SocialLinks compact />
          {!stage.stills && (
            <button type="button" className="film-toggle" aria-label={stage.playing ? "Pause footage" : "Play footage"}
              onClick={() => stage.setPlaying(!stage.playing)}>
              {stage.playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>
    </Section>
  )
}
