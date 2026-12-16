import { Box } from '@chakra-ui/react'
import { useSweepDelays } from '../../hooks'
import { glowOf, SWEEP_EDGE, SWEEP_TRAIL } from '../../utils'

/** The sweep: a fading trail behind a bright edge, turning by the clock every blip pings by. */
export function RadarSweep({ seconds }: { seconds: number }) {
  const { turn } = useSweepDelays(0, seconds)
  return (
    <Box
      position="absolute"
      inset={0}
      borderRadius="full"
      bg={SWEEP_TRAIL}
      pointerEvents="none"
      sx={{ animation: `radar-turn ${seconds}s linear ${turn} infinite` }}
      aria-hidden
    >
      <Box
        position="absolute"
        left="50%"
        top={0}
        h="50%"
        w="2px"
        ml="-1px"
        bg={SWEEP_EDGE}
        boxShadow={glowOf('success')}
      />
    </Box>
  )
}
