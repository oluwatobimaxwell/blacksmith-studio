import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Flex } from '@blacksmith/ui-kit'
import type { resolveTarget } from '../resolve-target'

interface Props {
  /** Where the notification leads; none for one about nothing in particular, which opens out instead. */
  target: ReturnType<typeof resolveTarget> | null
  isOpen: boolean
  onOpen: () => void
  children: ReactNode
}

const LOOK = {
  flex: 1,
  minW: 0,
  align: 'flex-start',
  gap: 'md',
  p: 'sm',
  textAlign: 'left',
  borderRadius: 'md',
  _focusVisible: { outline: 'none', boxShadow: 'ring' },
} as const

/** The part of a notification's row that opens it: a link to what it is about, in the app or out of it, or a button
 *  that opens it out to all it says. */
export function NotificationOpener({ target, isOpen, onOpen, children }: Props) {
  if (target?.kind === 'internal') {
    return (
      <Flex as={RouterLink} to={target.to} onClick={onOpen} {...LOOK}>
        {children}
      </Flex>
    )
  }
  if (target?.kind === 'external') {
    return (
      <Flex as="a" href={target.href} target="_blank" rel="noopener noreferrer" onClick={onOpen} {...LOOK}>
        {children}
      </Flex>
    )
  }
  return (
    <Flex as="button" type="button" aria-expanded={isOpen} onClick={onOpen} {...LOOK}>
      {children}
    </Flex>
  )
}
