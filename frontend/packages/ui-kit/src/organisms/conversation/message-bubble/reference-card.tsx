import type { ElementType } from 'react'
import { IconTile } from '../../../molecules/file-type/icon-tile'
import { CardFrame } from '../attachment/card-frame'
import type { ConversationReference } from '../types'
import { REFERENCE_ICONS } from './reference-icons'

interface ReferenceCardProps {
  reference: ConversationReference
  isOwn: boolean
  /** Router link component. Omitted, the card falls back to a plain anchor. */
  linkAs?: ElementType
}

/** Something in the app a message is about, as a card like a file's: its kind (or its own mark) on a tile, its title,
 *  and what it is or where it is kept. With somewhere to open, pressing it goes there, or opens it in place. */
export function ReferenceCard({ reference, isOwn, linkAs }: ReferenceCardProps) {
  const opens = !!(reference.onOpen || reference.href)
  const link = reference.onOpen
    ? { as: 'button' as const, type: 'button' as const, onClick: reference.onOpen, textAlign: 'left' as const }
    : reference.href
      ? { as: linkAs ?? 'a', ...(linkAs ? { to: reference.href } : { href: reference.href }) }
      : {}
  return (
    <CardFrame
      {...link}
      aria-label={opens ? `Open ${reference.title}` : undefined}
      mark={<IconTile icon={reference.mark?.icon ?? REFERENCE_ICONS[reference.kind]} color={reference.mark?.color} />}
      title={reference.title}
      meta={reference.detail}
      isOwn={isOwn}
      textDecoration="none"
      transition="transform 0.12s ease, border-color 0.12s ease"
      _hover={opens ? { transform: 'translateY(-1px)', borderColor: 'border', textDecoration: 'none' } : undefined}
      _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '2px' }}
    />
  )
}
