import { ArrowUp, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { site } from "@/content/generated"
import { SocialLinks } from "./social-links"

export function SiteFooter() {
  return (
    <footer className="portfolio-footer portfolio-width">
      <p className="footer-tagline">Writing my <span>story</span> as you <b>read</b> it.<i aria-hidden="true" /></p>
      <div>
        <a className="footer-email" href={`mailto:${site.email}`}>{site.email} <ArrowUpRight aria-hidden="true" /></a>
        <SocialLinks />
      </div>
      <div>
        <span>© {new Date().getFullYear()} {site.name}</span>
        <Link to="/">Back to top <ArrowUp size={16} aria-hidden="true" /></Link>
      </div>
    </footer>
  )
}
