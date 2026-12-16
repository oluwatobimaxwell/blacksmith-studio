import { ArrowRight } from 'lucide-react'
import { PlaceLink } from '../../../../place'
import { Link } from '@blacksmith/ui-kit'

/** The way to a deploy's log, inline at the end of the line it explains. */
export function LogLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      as={PlaceLink}
      to={href}
      display="inline-flex"
      alignItems="center"
      gap="2px"
      ml="sm"
      fontFamily="body"
      fontSize="12.5px"
      fontWeight={500}
      color="ink"
      whiteSpace="nowrap"
    >
      {label}
      <ArrowRight size={12} aria-hidden />
    </Link>
  )
}
