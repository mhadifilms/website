import type { FormEvent } from "react"
import { site } from "@/content/generated"
import { Macintosh } from "./macintosh"
import { SocialLinks } from "./social-links"

/** The page ends where it started, except this time the story on the screen is theirs. */
export function SiteFooter() {
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const story = String(new FormData(event.currentTarget).get("story"))
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent("My story")}&body=${encodeURIComponent(story)}`
  }
  return (
    <footer className="ending">
      <form action={`mailto:${site.email}`} method="post" encType="text/plain" onSubmit={send}>
        <h2><span>What’s <b>your</b></span> <span>story?</span></h2>
        <Macintosh>
          <textarea name="story" required aria-label="Your story" placeholder="Start typing…" spellCheck="false" />
        </Macintosh>
        <button type="submit">Send it to me</button>
      </form>
      <a className="ending-email" href={`mailto:${site.email}`}>{site.email}</a>
      <nav aria-label="Social links"><SocialLinks /></nav>
      <p>© {new Date().getFullYear()} {site.name}</p>
    </footer>
  )
}
