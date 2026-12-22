import type { KeyboardEvent } from "react"

// Keep normal Tab and modified link behavior, with arrow keys as a shortcut.
export function moveSectionFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const links = Array.from(event.currentTarget.querySelectorAll("a"))
  const index = links.indexOf(event.target as HTMLAnchorElement)
  if (index < 0) return

  let next: number
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowUp": next = (index + links.length - 1) % links.length; break
    case "ArrowRight":
    case "ArrowDown": next = (index + 1) % links.length; break
    case "Home": next = 0; break
    case "End": next = links.length - 1; break
    default: return
  }
  event.preventDefault()
  links[next].focus()
}
