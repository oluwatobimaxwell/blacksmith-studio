import type { ReactNode } from 'react'
import { ChatCardRow } from '@blacksmith/ui-kit'

interface Props {
  /** Pickable: the row is the radio's label, so a click anywhere on it picks. */
  isPickable: boolean
  isLit: boolean
  isFaded?: boolean
  align?: 'center' | 'flex-start'
  children: ReactNode
}

/** A radio row of a chat card: a faint wash on hover and when it is the one picked. */
export function RadioRow({ isPickable, isLit, isFaded = false, align = 'center', children }: Props) {
  return (
    <ChatCardRow
      as={isPickable ? 'label' : 'div'}
      role="group"
      direction="row"
      align={align}
      gap="sm"
      bg={isLit ? 'surface.subtle' : 'transparent'}
      opacity={isFaded ? 0.45 : 1}
      cursor={isPickable ? 'pointer' : 'default'}
      transition="background 0.15s ease"
      _hover={isPickable ? { bg: 'surface.subtle' } : undefined}
    >
      {children}
    </ChatCardRow>
  )
}
