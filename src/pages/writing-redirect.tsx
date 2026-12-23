import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import redirects from "../../content/writing-redirects.json"

const SUBSTACK = "https://mhadimedia.substack.com"

// Writing lives on Substack now. Old links to the site's own reader land on the same post there.
export default function WritingRedirect() {
  const { pathname } = useLocation()
  const target = (redirects as Record<string, string>)[pathname.replace(/\/+$/, "")] ?? SUBSTACK
  useEffect(() => window.location.replace(target), [target])
  return (
    <main id="content" className="grid min-h-svh place-items-center p-8 text-center">
      <p>Opening <a href={target}>this post on Substack</a>…</p>
    </main>
  )
}
