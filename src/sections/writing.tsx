import { ArrowUpRight } from "lucide-react"
import { Peg, Twine } from "@/components/things"
import { site } from "@/content/generated"
import { useLine } from "@/hooks/use-line"
import { SUBSTACK_URL } from "@/lib/archive-utils"
import { formatContentDate } from "@/lib/content-date"

export function WritingSection() {
  const wall = useLine()
  if (!site.selectedWriting.length) return null
  return (
    <section className="writing" aria-label="Creative Chaos">
      <h2>Creative <b>Chaos</b></h2>
      <div className="writing-wall" ref={wall}>
        <Twine />
        {site.selectedWriting.map(({ href, title, date, opening }) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="hung page" data-hang="">
            <Peg at={18} /><Peg at={82} />
            <span className="sheet">
              <span className="sheet-text">
                <strong>{title}</strong>
                <time dateTime={date}>{formatContentDate(date, "en")}</time>
                {opening.split("\n\n").map(paragraph => <span key={paragraph}>{paragraph}</span>)}
              </span>
            </span>
          </a>
        ))}
      </div>
      <a className="text-link" href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer">
        Read the rest on Substack <ArrowUpRight size={18} aria-hidden="true" />
      </a>
    </section>
  )
}
