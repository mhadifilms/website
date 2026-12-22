import { renderToStaticMarkup } from "react-dom/server"
import { StaticRouter } from "react-router-dom"
import { Opening, Story } from "@/components/opening"
import { PillNav } from "@/components/pill-nav"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { WorkSection } from "@/sections/work"
import { WritingSection } from "@/sections/writing"

// GitHub Pages can serve the actual introduction and work before the app loads.
// Share the components and generated content so the two versions stay in sync.
export function renderPortfolio(id: string, path: string) {
  const html = renderToStaticMarkup(
    <StaticRouter location={path}>
      <div className="portfolio" data-static-portfolio="">
        <SiteHeader />
        <main id="content">
          {id === "home" && <Opening />}
          {id === "about" && <Story />}
          <WorkSection />
          <WritingSection />
        </main>
        <SiteFooter />
        <PillNav activeId={id} />
      </div>
    </StaticRouter>,
  )
  // Link directly to the generated directories on static hosts. Without the
  // slash, a host with SPA fallback can serve the homepage for another route.
  return html.replace(/href="(\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)(?=["#?])/g, 'href="$1/')
}
