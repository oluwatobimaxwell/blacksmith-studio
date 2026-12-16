import { Box } from '@chakra-ui/react'

interface PulseHaloProps {
  /** How far the beam reaches past the mark, in pixels. */
  reach: number
  /** How long one beam takes, in seconds. */
  seconds: number
  /** Green for the stop you are on, yellow for one waiting to be booked again. */
  tone?: 'success' | 'warning'
}

const BEAMS = [0, 0.5]

/** Rings beaming out from a mark, one after another, to draw the eye to where you are: a stop on the road, a step on a task. */
export function PulseHalo({ reach, seconds, tone = 'success' }: PulseHaloProps) {
  return (
    <>
      {BEAMS.map((delay) => (
        <Box
          key={delay}
          position="absolute"
          inset={`-${reach}px`}
          borderRadius="full"
          border="2px solid"
          borderColor={tone}
          bg={`${tone}.soft`}
          pointerEvents="none"
          sx={{
            animation: `journey-beam ${seconds}s cubic-bezier(0.22, 1, 0.36, 1) ${delay * seconds}s infinite`,
            '@keyframes journey-beam': {
              '0%': { transform: 'scale(0.8)', opacity: 0.9 },
              '100%': { transform: 'scale(1.45)', opacity: 0 },
            },
            '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: delay ? 0 : 0.6 },
          }}
        />
      ))}
    </>
  )
}
