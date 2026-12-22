import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export interface PictureCardProps {
  /** On top: an image, or a mark for what kind of thing it is. */
  picture: ReactNode
  title: string
  /** At the foot's end, in grey: when it changed, its code. */
  end?: ReactNode
  onClick: () => void
}

/** One thing in a row of cards, as Claude lists its recent artifacts under the chat box: a picture on top, then the
 *  title and a grey word on one line. The whole card is the button. */
export function PictureCard({ picture, title, end, onClick }: PictureCardProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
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
        <Text as="span" flex={1} minW={0} fontSize="13.5px" fontWeight={500} color="ink" noOfLines={1} title={title}>
          {title}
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
