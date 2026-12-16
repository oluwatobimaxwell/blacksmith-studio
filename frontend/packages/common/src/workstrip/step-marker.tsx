import { Check, Minus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, useLayerStyle } from '@blacksmith/ui-kit'
import { PulseHalo } from '../pulse-halo'
import type { PipelineStepState } from './types'

interface StepMarkerProps {
  state: PipelineStepState
  tone: string
  isLive: boolean
  /** No halo around the step being stood on: where several markers sit close, one pulsing is plenty of motion. */
  isCalm?: boolean
}

/**
 * One node on the pipeline.
 *
 * Filled means behind you, ringed means you are standing on it, hollow
 * means ahead. The shapes carry the state on their own so the meaning
 * survives for a reader who cannot separate the tones.
 */
export function StepMarker({ state, tone, isLive, isCalm = false }: StepMarkerProps) {
  const isReached = state === 'done'
  const isHere = state === 'active' || state === 'attention'
  const color = isHere || isReached ? tone : 'ink.faint'
  const dotStyle = useLayerStyle('stepDot')

  return (
    <Flex
      align="center"
      justify="center"
      boxSize="22px"
      flexShrink={0}
      borderRadius="full"
      bg={isReached ? color : 'transparent'}
      border={isReached ? 'none' : '1px solid'}
      borderColor={isHere ? color : 'border'}
      borderStyle={state === 'todo' ? 'dashed' : 'solid'}
      color={isReached ? 'surface.canvas' : color}
      boxShadow={isHere ? `0 0 0 3px var(--chakra-colors-surface-subtle)` : 'none'}
      transition="border-color 0.15s ease, background-color 0.15s ease"
      position="relative"
      data-state={state}
      sx={dotStyle}
    >
      {isHere && !isCalm && <PulseHalo reach={6} seconds={2.2} tone={state === 'attention' ? 'warning' : 'success'} />}
      {isReached ? (
        <Check size={13} strokeWidth={2.5} aria-hidden />
      ) : state === 'skipped' ? (
        <Minus size={12} aria-hidden />
      ) : isLive ? (
        <LiveDot intent="working" aria-hidden />
      ) : (
        <Box data-centre boxSize="7px" borderRadius="full" bg={isHere ? color : 'transparent'} />
      )}
    </Flex>
  )
}
