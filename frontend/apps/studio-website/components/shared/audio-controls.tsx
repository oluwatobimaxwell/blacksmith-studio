'use client'

import { HStack, type StackProps } from '@chakra-ui/react'
import { Button, IconButton, Spinner, Tooltip } from '@ui-kit/atoms'
import { Pause, Play } from 'lucide-react'
import { formatPlaybackRate } from '@/lib/playback-rate'
import { AudioSeekBar } from './audio-seek-bar'
import { AudioSkipButton } from './audio-skip-button'
import type { AudioPlayer } from './hooks/use-audio-player'

export interface AudioControlsProps extends StackProps {
  player: AudioPlayer
  /** What is playing, for the controls' names: "the podcast". */
  label: string
  /** The controls of a page's main recording: a bigger play button. */
  isLarge?: boolean
}

/** A recording's controls: play or pause, where it is, a skip back and forward, and how fast it plays. */
export function AudioControls({ player, label, isLarge = false, ...rest }: AudioControlsProps) {
  const PlayIcon = player.isPlaying ? Pause : Play
  const playSize = isLarge ? '44px' : '34px'
  return (
    <HStack spacing="sm" w="full" align="center" {...rest}>
      <IconButton
        aria-label={`${player.isPlaying ? 'Pause' : 'Play'} ${label}`}
        icon={
          player.isPlaying && player.isWaiting ? (
            <Spinner size="sm" />
          ) : (
            <PlayIcon size={isLarge ? 17 : 13} fill="currentColor" aria-hidden />
          )
        }
        boxSize={playSize}
        minW={playSize}
        borderRadius="full"
        bg="action"
        color="action.contrast"
        _hover={{ transform: 'scale(1.04)' }}
        _active={{ transform: 'scale(0.96)' }}
        transition="transform 120ms ease"
        flexShrink={0}
        onClick={player.toggle}
      />
      <AudioSeekBar
        flex={1}
        minW={0}
        current={player.current}
        duration={player.duration}
        onSeek={player.seek}
        label={label}
      />
      <HStack spacing="2px" flexShrink={0}>
        <AudioSkipButton isBack onSkip={player.skip} />
        <AudioSkipButton onSkip={player.skip} />
        <Tooltip label="Playback speed" openDelay={300}>
          <Button
            aria-label={`Playback speed, ${formatPlaybackRate(player.rate)}`}
            variant="ghost"
            size="xs"
            h="28px"
            minW="38px"
            px="xs"
            borderRadius="full"
            fontSize="12px"
            fontWeight={600}
            color="ink.muted"
            _hover={{ color: 'ink', bg: 'wash.strong' }}
            sx={{ fontVariantNumeric: 'tabular-nums' }}
            onClick={player.changeRate}
          >
            {formatPlaybackRate(player.rate)}
          </Button>
        </Tooltip>
      </HStack>
    </HStack>
  )
}
