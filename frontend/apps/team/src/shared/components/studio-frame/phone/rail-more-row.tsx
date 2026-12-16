import { Link } from 'react-router-dom'
import { NavItem, Text } from '@blacksmith/ui-kit'
import type { RailEntry } from '../utils'

interface Props {
  entry: RailEntry
  onOpen: () => void
}

/** A page under More on a phone: its icon and name across the sheet, and what is waiting on it. */
export function RailMoreRow({ entry, onOpen }: Props) {
  const count = entry.badge && (
    <Text as="span" fontSize="12px" fontWeight={600} color={entry.badge.tone ?? 'accent'}>
      {entry.badge.count}
    </Text>
  )
  return (
    <NavItem
      as={Link}
      to={entry.href}
      tone="canvas"
      icon={entry.icon}
      label={entry.label}
      badge={count}
      isActive={entry.isActive}
      onClick={onOpen}
    />
  )
}
