import { renderToStaticMarkup } from "react-dom/server"
import { StaticRouter } from "react-router-dom"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { HomeSection } from "@/sections/home"
import { WorkSection } from "@/sections/work"
import { AboutSection } from "@/sections/about"

// GitHub Pages can serve the actual introduction and work before the app loads.
// Share the components and generated content so the two versions stay in sync.
export function renderPortfolio(id: string, path: string) {
  const html = renderToStaticMarkup(
    <StaticRouter location={path}>
      <div className="portfolio" data-static-portfolio="">
        <SiteHeader activeId={id} />
        <main id="content" className="portfolio-width">
          {id === "home" && <HomeSection />}
          {(id === "home" || id === "work") && <WorkSection />}
          {(id === "home" || id === "about") && <AboutSection />}
          <a className="text-link" href="/experiences">Experience</a>
        </main>
        <SiteFooter />
      </div>
    </StaticRouter>,
  )
  // Link directly to the generated directories on static hosts. Without the
  // slash, a host with SPA fallback can serve the homepage for another route.
  return html.replace(/href="(\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)(?=["#?])/g, 'href="$1/')
}
