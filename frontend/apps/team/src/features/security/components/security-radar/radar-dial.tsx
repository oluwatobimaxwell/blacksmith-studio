import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { dialTicks, HUB_RADIUS, SEVERITY_RADIUS } from '../../utils'

const TICKS = dialTicks()
const RINGS = Object.values(SEVERITY_RADIUS)

/** The radar's face: a ring per severity, the hub's edge, and ticks round the rim. Never changes, so drawn once. */
export const RadarDial = memo(function RadarDial() {
  return (
    <Box as="svg" viewBox="-1 -1 2 2" position="absolute" inset={0} w="full" h="full" color="border" aria-hidden>
      {RINGS.map((ring) => (
        <circle
          key={ring}
          r={ring}
          fill="none"
          stroke="currentColor"
          strokeWidth={0.003}
          strokeDasharray="0.01 0.012"
        />
      ))}
      <circle r={HUB_RADIUS} fill="none" stroke="currentColor" strokeWidth={0.003} />
      <circle r={0.99} fill="none" stroke="currentColor" strokeWidth={0.004} />
      {TICKS.map((tick) => (
        <line
          key={tick.angle}
          x1={tick.from.x}
          y1={tick.from.y}
          x2={tick.to.x}
          y2={tick.to.y}
          stroke="currentColor"
          strokeWidth={tick.long ? 0.006 : 0.003}
        />
      ))}
    </Box>
  )
})
