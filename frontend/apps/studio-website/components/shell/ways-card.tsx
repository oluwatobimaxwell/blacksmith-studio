'use client'

import { Box } from '@chakra-ui/react'
import { WAYS } from '@/data/home/ways'
import { RailCard } from './rail-card'
import { WayRow } from './way-row'

/** The three ways to use the studio, each a way into it. */
export function WaysCard() {
  return (
    <RailCard title="Ways to run it">
      <Box as="ul">
        {WAYS.map((way) => (
          <WayRow key={way.name} way={way} />
        ))}
      </Box>
    </RailCard>
  )
}
