import { site } from "@/content/generated"

const names: Record<string, string> = { Linkedin: "LinkedIn", Twitter: "X" }

export function SocialLinks({ only }: { only?: string[] }) {
  return site.socials.filter(({ label }) => !only || only.includes(label)).map(({ label, href }) => (
    <a key={label} href={href} data-profile={label} target="_blank" rel="noreferrer">{names[label] ?? label}</a>
  ))
}
