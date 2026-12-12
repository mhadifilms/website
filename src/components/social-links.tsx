import { ArrowUpRight } from "lucide-react"
import { site } from "@/content/generated"
import { GitHubIcon, InstagramIcon, LinkedinIcon, SubstackIcon, TwitterIcon, YouTubeIcon } from "./social-icons"

const icons = {
  GitHub: GitHubIcon, Instagram: InstagramIcon, Linkedin: LinkedinIcon,
  Substack: SubstackIcon, Twitter: TwitterIcon, YouTube: YouTubeIcon,
}

export function SocialLinks({ compact = false }: { compact?: boolean }) {
  const profiles = compact
    ? ["Linkedin", "GitHub", "Instagram", "YouTube"].map(label => site.socials.find(link => link.label === label))
    : site.socials
  return (
    <nav className={compact ? "profile-icons" : "profile-links"} aria-label={compact ? "Profiles" : "Social links"}>
      {profiles.map(profile => {
        if (!profile) return null
        const Icon = icons[profile.label as keyof typeof icons] || ArrowUpRight
        const label = profile.label === "Linkedin" ? "LinkedIn" : profile.label === "Twitter" ? "X" : profile.label
        return (
          <a key={profile.label} href={profile.href} aria-label={label} title={label} target="_blank" rel="noreferrer">
            <Icon />{!compact && label}
          </a>
        )
      })}
    </nav>
  )
}
