import { useLayoutEffect, useRef } from "react"
import { hang } from "@/lib/line"

/** Hangs everything marked data-hang inside the returned element on a string. */
export function useLine() {
  const wall = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = wall.current!
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    let line = hang(element, { still: query.matches })
    const change = () => {
      line.stop()
      line = hang(element, { still: query.matches })
    }
    query.addEventListener("change", change)
    return () => { query.removeEventListener("change", change); line.stop() }
  }, [])
  return wall
}
