import { Link } from "react-router-dom"
import { site } from "@/content/generated"
import { SocialLinks } from "./social-links"

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="site-name" to="/">{site.name}</Link>
      <nav aria-label="Elsewhere">
        <SocialLinks only={["Substack", "YouTube", "Linkedin"]} />
        <a href={`mailto:${site.email}`}>Email</a>
      </nav>
    </header>
  )
}
