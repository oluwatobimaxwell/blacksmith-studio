// eslint-disable-next-line @typescript-eslint/no-deprecated
import { Github, type LucideProps } from 'lucide-react'

/**
 * `GithubMark` — the GitHub octocat icon, sourced from `lucide-react`'s
 * deprecated brand-icon set. The deprecation is contained here so
 * the rest of the codebase imports a stable name and we have a
 * single swap-point when lucide finally removes the brand glyphs
 * (track issue: lucide-icons/lucide#670).
 */
export function GithubMark(props: LucideProps) {
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return <Github {...props} />
}
