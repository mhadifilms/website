import type { ComponentProps } from "react"
import { Link } from "react-router-dom"
import { archiveEntryLink } from "@/lib/archive-utils"
import type { ArchiveCategory } from "@/content/types"

type Props = Omit<ComponentProps<"a">, "href"> & {
  item: { category?: ArchiveCategory; slug?: string; href?: string }
}

// One place decides whether an entry opens on this site or on its original platform.
export function EntryLink({ item, ...props }: Props) {
  const { href, external } = archiveEntryLink(item)
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
    : <Link to={href} {...props} />
}
