import { ExternalLink } from 'lucide-react'
import { Link } from '@blacksmith/ui-kit'
import type { AppInfoRow } from '../../utils'

/** One value of an app's Information: plain, a link by its text, or, for a link that is only its address, the way
 *  out to it. */
export function AppInfoValue({ row }: { row: AppInfoRow }) {
  if (!row.url) return <>{row.value}</>
  if (row.value) {
    return (
      <Link href={row.url} isExternal>
        {row.value}
      </Link>
    )
  }
  return (
    <Link
      href={row.url}
      isExternal
      aria-label={`${row.label} (opens in a new tab)`}
      color="ink.muted"
      display="inline-flex"
    >
      <ExternalLink size={14} aria-hidden />
    </Link>
  )
}
