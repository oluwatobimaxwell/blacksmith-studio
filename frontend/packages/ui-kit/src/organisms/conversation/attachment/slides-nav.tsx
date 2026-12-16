import { ChevronLeft, ChevronRight } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { IconButton } from '../../../atoms/icon-button'
import { Text } from '../../../atoms/text'
import { Tooltip } from '../../../atoms/tooltip'

interface Props {
  index: number
  count: number
  onGo: (index: number) => void
}

/** Floating under a deck: back a slide, where you are, on a slide. */
export function SlidesNav({ index, count, onGo }: Props) {
  return (
    <HStack
      position="absolute"
      bottom="md"
      left="50%"
      transform="translateX(-50%)"
      zIndex={2}
      spacing="xs"
      px="xs"
      py="4px"
      bg="rgba(0,0,0,0.7)"
      color="white"
      borderRadius="full"
      backdropFilter="blur(12px)"
    >
      <Tooltip label="Previous slide" openDelay={300}>
        <IconButton
          aria-label="Previous slide"
          icon={<ChevronLeft size={16} aria-hidden />}
          size="sm"
          variant="ghost"
          color="white"
          _hover={{ bg: 'rgba(255,255,255,0.15)' }}
          isDisabled={index <= 0}
          onClick={() => onGo(index - 1)}
        />
      </Tooltip>
      <Text
        as="span"
        px="xs"
        fontSize="12.5px"
        fontWeight={600}
        color="white"
        whiteSpace="nowrap"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        Slide {index + 1} of {count}
      </Text>
      <Tooltip label="Next slide" openDelay={300}>
        <IconButton
          aria-label="Next slide"
          icon={<ChevronRight size={16} aria-hidden />}
          size="sm"
          variant="ghost"
          color="white"
          _hover={{ bg: 'rgba(255,255,255,0.15)' }}
          isDisabled={index >= count - 1}
          onClick={() => onGo(index + 1)}
        />
      </Tooltip>
    </HStack>
  )
}
