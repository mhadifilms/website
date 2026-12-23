import type { ReactNode } from "react"

/** The Macintosh from the original site. Whatever is passed in plays on its screen. */
export function Macintosh({ children }: { children?: ReactNode }) {
  return (
    <span className="mac">
      <img className="mac-case" src="/media/macintosh.webp" alt="" width="1831" height="1789" draggable={false} />
      <span className="mac-screen">{children}</span>
    </span>
  )
}
