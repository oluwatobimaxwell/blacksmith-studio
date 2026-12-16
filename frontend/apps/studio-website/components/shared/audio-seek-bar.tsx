'use client'

import { HStack, type StackProps } from '@chakra-ui/react'
import { Slider, SliderFilledTrack, SliderThumb, SliderTrack, Text } from '@ui-kit/atoms'
import { formatAudioTime } from '@/lib/format-audio-time'

interface Props extends StackProps {
  current: number
  duration: number
  onSeek: (seconds: number) => void
  /** What is playing, for the bar's name. */
  label: string
}

/** Where a recording is: the time played, a bar to drag or tap, and the time left. */
export function AudioSeekBar({ current, duration, onSeek, label, ...rest }: Props) {
  return (
    <HStack spacing="sm" role="group" sx={{ fontVariantNumeric: 'tabular-nums' }} {...rest}>
      <Text as="span" minW="32px" textAlign="right" fontSize="12px" color="ink.muted">
        {formatAudioTime(current)}
      </Text>
      <Slider
        aria-label={`Where you are in ${label}`}
        value={current}
        max={duration || 1}
        step={0.1}
        focusThumbOnChange={false}
        onChange={onSeek}
        flex={1}
        py="10px"
        cursor="pointer"
      >
        <SliderTrack h="3px" borderRadius="full" bg="wash.stronger">
          <SliderFilledTrack bg="ink" />
        </SliderTrack>
        <SliderThumb
          boxSize="10px"
          bg="ink"
          border="none"
          boxShadow="0 0 0 3px var(--chakra-colors-wash-strong)"
          opacity={{ base: 1, md: 0 }}
          transition="opacity 150ms ease, transform 150ms ease"
          _groupHover={{ opacity: 1 }}
          _focusVisible={{ opacity: 1, boxShadow: '0 0 0 4px var(--chakra-colors-focus-ring)' }}
        />
      </Slider>
      <Text as="span" minW="36px" fontSize="12px" color="ink.muted">
        -{formatAudioTime(duration - current)}
      </Text>
    </HStack>
  )
}
