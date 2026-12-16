import type { ReactNode } from 'react'
import { ChevronRight, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  children: ReactNode
  /** At the row's end: a state, a count, or an action. */
  meta?: ReactNode
  /** A code name, such as a branch or a machine, in the mono face. */
  isMono?: boolean
  isMuted?: boolean
  /** Opens a page in the app, or something within this one. */
  to?: string | (() => void)
  /** Opens elsewhere, in a new tab. */
  href?: string
  onClick?: () => void
  label?: string
}

const ROW = {
  align: 'center',
  gap: 'sm',
  minH: '32px',
  px: 'sm',
  mx: '-sm',
  borderRadius: 'md',
  textAlign: 'left',
  transition: 'background-color 120ms ease',
  _focusVisible: { outline: '2px solid', outlineColor: 'border.focus', outlineOffset: '-2px' },
} as const

const ACTION = { ...ROW, 'data-group': true, _hover: { bg: 'surface.raised' } } as const

/** One line of a details card: an icon, what it names, and at the end how it stands. Lifts on hover when it opens
 *  something: a chevron when that is in the app, a mark on hover when it is elsewhere. */
export function DetailRow({ icon, children, meta, isMono = false, isMuted = false, to, href, onClick, label }: Props) {
  const color = isMuted ? 'ink.muted' : 'ink'
  const content = (
    <>
      <Flex color="ink.faint" flexShrink={0} aria-hidden>
        {icon}
      </Flex>
      <Text
        as="span"
        fontSize={isMono ? '12.5px' : '13px'}
        color="inherit"
        fontFamily={isMono ? 'mono' : undefined}
        noOfLines={1}
        flex={1}
        minW={0}
      >
        {children}
      </Text>
      {meta && (
        <Flex align="center" gap="xs" flexShrink={0} fontSize="12px" color="ink.muted">
          {meta}
        </Flex>
      )}
      {to && (
        <Flex color="ink.faint" flexShrink={0} aria-hidden>
          <ChevronRight size={14} />
        </Flex>
      )}
      {href && (
        <Flex
          color="ink.muted"
          flexShrink={0}
          opacity={0}
          transition="opacity 120ms ease"
          _groupHover={{ opacity: 1 }}
          _groupFocusVisible={{ opacity: 1 }}
          aria-hidden
        >
          <ExternalLink size={13} />
        </Flex>
      )}
    </>
  )
  if (typeof to === 'function')
    return (
      <Flex as="button" type="button" onClick={to} aria-label={label} color={color} {...ACTION}>
        {content}
      </Flex>
    )
  if (to)
    return (
      <Flex as={Link} to={to} aria-label={label} color={color} {...ACTION}>
        {content}
      </Flex>
    )
  if (href)
    return (
      <Flex as="a" href={href} target="_blank" rel="noreferrer" aria-label={label} color={color} {...ACTION}>
        {content}
      </Flex>
    )
  if (onClick)
    return (
      <Flex as="button" type="button" onClick={onClick} aria-label={label} color={color} {...ACTION}>
        {content}
      </Flex>
    )
  return (
    <Flex color={color} {...ROW}>
      {content}
    </Flex>
  )
}
