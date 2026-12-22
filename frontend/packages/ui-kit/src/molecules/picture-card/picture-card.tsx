import type { DragEventHandler, ElementType, ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export interface PictureCardProps {
  /** On top: an image, or a mark for what kind of thing it is. */
  picture: ReactNode
  title: string
  /** At the foot's start in place of the title, when the picture already says it: what kind of thing it is. */
  label?: string
  /** At the foot's end, in grey: when it changed, its code. */
  end?: ReactNode
  /** Where it opens, as a link; the card is a button for `onClick` without one. */
  to?: string
  /** The router's link the card renders as when it has `to`. */
  linkAs?: ElementType
  onClick?: () => void
  /** Picks it up, to drop it somewhere that takes it. */
  onDragStart?: DragEventHandler
}

/** One thing in a row of cards, as Claude lists its recent artifacts under the chat box: a picture on top, then the
 *  title and a grey word on one line. The whole card is the link, or the button, and may be
 *  picked up and dropped. */
export function PictureCard({ picture, title, label, end, to, linkAs = 'a', onClick, onDragStart }: PictureCardProps) {
  const asLink = to
    ? { as: linkAs, to, href: linkAs === 'a' ? to : undefined }
    : { as: 'button' as const, type: 'button' as const }
  return (
    <Flex
      {...asLink}
      onClick={onClick}
      draggable={onDragStart ? true : undefined}
      onDragStart={onDragStart}
      aria-label={title}
      direction="column"
      textAlign="left"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="xl"
      overflow="hidden"
      bg="surface.paper"
      transition="border-color 0.14s ease"
      _hover={{ borderColor: 'border' }}
      _focusVisible={quietFocusRing}
    >
      <Flex h="104px" w="full" align="center" justify="center" bg="surface.subtle" position="relative">
        {picture}
      </Flex>
      <Flex w="full" align="baseline" gap="sm" px="md" py="sm" minW={0}>
        <Text
          as="span"
          flex={1}
          minW={0}
          fontSize={label ? '12.5px' : '13.5px'}
          fontWeight={label ? 400 : 500}
          color={label ? 'ink.muted' : 'ink'}
          noOfLines={1}
          title={label ? undefined : title}
        >
          {label ?? title}
        </Text>
        {end && (
          <Text as="span" flexShrink={0} fontSize="12px" color="ink.faint">
            {end}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
