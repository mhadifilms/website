import { EntryLink } from "@/components/entry-link"
import { Section } from "@/components/section"
import { Cue, Thing, Twine } from "@/components/things"
import { site } from "@/content/generated"
import { useLine } from "@/hooks/use-line"

export function WorkSection() {
  const wall = useLine()
  return (
    <Section id="work" label="Work" className="work">
      <h2>Some of my <b>work</b></h2>
      <div className="work-wall" ref={wall}>
        <Twine />
        {site.featuredWork.map(item => (
          <article key={item.title} className="work-item" data-form={item.form}>
            {/* The title below is the link that counts. This one is for people who reach for the object. */}
            <EntryLink item={item} className="things" tabIndex={-1} aria-hidden="true"><Thing item={item} /></EntryLink>
            <div className="work-note">
              <h3><EntryLink item={item}>{item.title}</EntryLink></h3>
              <p>{item.summary}</p>
            </div>
          </article>
        ))}
        <Cue className="work-cue">you can pull on these</Cue>
      </div>
    </Section>
  )
}
