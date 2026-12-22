import { Link as RouterLink } from 'react-router-dom'
import { Link } from '@blacksmith/ui-kit'
import type { SinceItem } from '../../utils'

/** One thing that changed, as a line linking to where it happened; red when it went wrong. */
export function SinceChip({ item }: { item: SinceItem }) {
  const isDanger = item.tone === 'danger'
  return (
    <Link
      as={RouterLink}
      to={item.href}
      fontSize="13px"
      color={isDanger ? 'danger' : 'ink'}
      _hover={{ color: isDanger ? 'danger' : 'ink', textDecoration: 'underline' }}
    >
      {item.label}
    </Link>
  )
}
