import { isValidElement, type ComponentType, type ReactElement, type ReactNode } from 'react'
import { Box, Flex, type FlexProps } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

export interface ChatCardProps extends Omit<FlexProps, 'title'> {
  /** What kind of card it is, before the title: an icon drawn at the card's size, or an element drawn as it is, such
   *  as an app's own logo. */
  icon?: ComponentType<{ size?: number; 'aria-hidden'?: boolean }> | ReactElement
  /** The header's words: what the card is about. */
  title?: ReactNode
  /** At the header's end: how it stands, usually a `ChatCardStatus`. */
  status?: ReactNode
  /** Quiet lines under the title, still in the header. */
  description?: ReactNode
  /** Above the card: a `ChatCardNotice` when it needs the reader. */
  notice?: ReactNode
  /** At the bottom, to the right: the card's actions, as small pills. */
  footer?: ReactNode
  /** The full width of the thread, for logs and code; otherwise as wide as its content, up to a reading width. */
  isWide?: boolean
  /** Its rows, each a `ChatCardRow`. */
  children?: ReactNode
}

/**
 * Something an agent put in a chat beside its words: a step, a question, a
 * proposal. A tinted header says what it is; flush rows under it, split by
 * hairlines, say the rest; small pills at the bottom act on it. As wide as
 * its content, never the whole thread unless it holds a log.
 */
export function ChatCard({
  icon: Icon,
  title,
  status,
  description,
  notice,
  footer,
  isWide = false,
  children,
  ...rest
}: ChatCardProps) {
  const hasHeader = Boolean(Icon || title || status || description)
  const card = (
    <Flex
      direction="column"
      w={isWide ? 'full' : 'fit-content'}
      maxW={isWide ? 'full' : 'min(100%, 560px)'}
      minW={isWide ? undefined : 'min(100%, 300px)'}
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.canvas"
      overflow="hidden"
      {...rest}
    >
      {hasHeader && (
        <Flex direction="column" gap="xs" px="md" py="sm" bg="surface.raised">
          {(Icon || title || status) && (
            <Flex align="flex-start" gap="sm" minH="22px">
              {Icon && (
                <Box color="ink.faint" display="inline-flex" flexShrink={0} pt="4px">
                  {isValidElement(Icon) ? Icon : <Icon size={13} aria-hidden />}
                </Box>
              )}
              {title && (
                <Text as="div" fontSize="13.5px" color="ink" lineHeight="1.55" minW={0} flex={1}>
                  {title}
                </Text>
              )}
              {status && (
                <Flex ml="auto" pl="sm" pt="2px" align="center" gap="xs" flexShrink={0}>
                  {status}
                </Flex>
              )}
            </Flex>
          )}
          {description && (
            <Box fontSize="12.5px" color="ink.muted" lineHeight="1.55" pl={Icon ? '21px' : 0}>
              {description}
            </Box>
          )}
        </Flex>
      )}
      {children}
      {footer && (
        <Flex
          align="center"
          justify="flex-end"
          gap="xs"
          px="md"
          py="sm"
          borderTopWidth={children ? 0 : '1px'}
          borderColor="border.subtle"
        >
          {footer}
        </Flex>
      )}
    </Flex>
  )
  if (!notice) return card
  return (
    <Flex direction="column" align="flex-start" gap="sm" w={isWide ? 'full' : undefined}>
      {notice}
      {card}
    </Flex>
  )
}
