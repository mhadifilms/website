import type { ReactNode, Ref } from "react"

type SectionProps = {
  ref?: Ref<HTMLElement>
  id: string
  label: string
  className?: string
  children: ReactNode
}

export function Section({ ref, id, label, className, children }: SectionProps) {
  return (
    <section
      ref={ref}
      id={id}
      data-section-id={id}
      tabIndex={-1}
      aria-label={label}
      className={className}
    >
      {children}
    </section>
  )
}
