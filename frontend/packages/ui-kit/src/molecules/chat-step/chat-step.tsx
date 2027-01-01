import { Children, useState, type ReactNode } from 'react'
import { Box, Flex, VisuallyHidden } from '@chakra-ui/react'
import { ChevronRight } from 'lucide-react'
import { ChatStepIcon } from './chat-step-icon'
import type { ChatIconType } from '../chat-card/chat-icon'
import { Text } from '../../atoms/text'
import { ChatCardStatus, type ChatCardStatusProps } from '../chat-card/chat-card-status'

export interface ChatStepProps {
  /** What kind of step it is: an icon drawn at the line's size, or an element drawn as it is, such as an app's logo. */
  icon?: ChatIconType
  /** What happened, in one line. */
  title: ReactNode
  /** One quiet fact after it, such as what the steps did or the address it answered at. */
  detail?: ReactNode
  /** How it stands, at the line's end: a dot and a few words. One still under way shows a loader in the icon's place
   *  instead. Leave it out when nothing is worth saying. */
  standing?: ChatCardStatusProps | null
  /** Anything else at the line's end that stays in view, such as an offer waiting on the reader. */
  status?: ReactNode
  /** Still under way, whatever its standing says: a loader takes the icon's place. */
  isLive?: boolean
  /** Quiet actions just after the line, shown while the pointer is on it, and always on a touch screen. */
  actions?: ReactNode
  /** What opening the line shows, on a rail under it. */
  children?: ReactNode
  /** Opened at first, for a step whose detail the reader needs, such as a failure. */
  isOpenAtFirst?: boolean
}

/**
 * A step an agent took, in a chat: one quiet line beside its words, not a card. What it did and one fact; how it
 * stands only when that matters; the detail a click away on a rail, as the tool calls fold; its actions on hover.
 */
export function ChatStep({
  icon: Icon,
  title,
  detail,
  standing,
  status,
  isLive: isLiveProp = false,
  actions,
  children,
  isOpenAtFirst = false,
}: ChatStepProps) {
  const [isOpen, setOpen] = useState(isOpenAtFirst)
  const hasActions = Children.toArray(actions).length > 0
  // Children all left out, such as `cond && <X />` each false, leave nothing to open.
  const canOpen = Children.toArray(children).length > 0
  const isLive = isLiveProp || Boolean(standing?.isWorking)
  const shown = standing && !standing.isWorking ? standing : null
  return (
    <Flex direction="column" gap="2px" minW={0} role="group">
      <Flex align="center" gap="sm" minH="26px" minW={0}>
        <Flex
          as={canOpen ? 'button' : 'div'}
          {...(canOpen ? { type: 'button' } : {})}
          aria-expanded={canOpen ? isOpen : undefined}
          onClick={canOpen ? () => setOpen((open) => !open) : undefined}
          align="center"
          gap="sm"
          minW={0}
          textAlign="left"
          color="ink.muted"
          cursor={canOpen ? 'pointer' : 'default'}
          _hover={canOpen ? { color: 'ink' } : undefined}
          transition="color 120ms ease"
        >
          <ChatStepIcon icon={Icon} isLive={isLive} />
          {/* The loader says it works to the eye only: its words, such as "Building", for a screen reader. */}
          {standing?.isWorking && <VisuallyHidden>{standing.label}</VisuallyHidden>}
          <Text as="span" fontSize="13px" color="inherit" noOfLines={1} minW={0}>
            {title}
            {detail && (
              <Text as="span" color="ink.faint">
                {' · '}
                {detail}
              </Text>
            )}
          </Text>
          {canOpen && (
            <Box
              as={ChevronRight}
              boxSize="12px"
              flexShrink={0}
              color="ink.faint"
              transform={isOpen ? 'rotate(90deg)' : undefined}
              transition="transform 120ms ease"
              aria-hidden
            />
          )}
        </Flex>
        {(shown || status) && (
          <Flex align="center" gap="sm" flexShrink={0}>
            {shown && <ChatCardStatus {...shown} />}
            {status}
          </Flex>
        )}
        {hasActions && (
          <Flex
            align="center"
            gap="2px"
            flexShrink={0}
            opacity={0}
            transition="opacity 120ms ease"
            _groupHover={{ opacity: 1 }}
            _groupFocusWithin={{ opacity: 1 }}
            sx={{ '@media (hover: none)': { opacity: 1 } }}
          >
            {actions}
          </Flex>
        )}
      </Flex>
      {canOpen && isOpen && (
        <Flex
          direction="column"
          gap="xs"
          ml="6px"
          pl="15px"
          py="xs"
          borderLeftWidth="1px"
          borderColor="border.subtle"
          minW={0}
        >
          {children}
        </Flex>
      )}
    </Flex>
  )
}
