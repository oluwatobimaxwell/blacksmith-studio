import { Box, Center, useToken } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ProjectHealth } from '../../../utils'

const SIZE = 92
const STROKE = 7
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** The project's health as a ring filled to its score, in the colour it stands in, the figure in its middle. */
export function HealthRing({ health }: { health: ProjectHealth }) {
  const [track, fill] = useToken('colors', ['border.subtle', health.tone])
  const filled = (health.score / 100) * CIRCUMFERENCE
  return (
    <Center
      position="relative"
      w={`${SIZE}px`}
      h={`${SIZE}px`}
      flexShrink={0}
      role="img"
      aria-label={`Project health ${health.score} of 100: ${health.label}`}
    >
      <Box
        as="svg"
        position="absolute"
        inset={0}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        transform="rotate(-90deg)"
        aria-hidden
      >
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={track} strokeWidth={STROKE} />
        <Box
          as="circle"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={fill}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          transition="stroke-dasharray 0.6s cubic-bezier(0.2, 0, 0, 1)"
        />
      </Box>
      <Text
        as="span"
        fontSize="26px"
        fontWeight={600}
        letterSpacing="-0.03em"
        color="ink"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {health.score}
      </Text>
    </Center>
  )
}
