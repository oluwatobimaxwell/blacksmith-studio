'use client'

import { Box, Wrap } from '@chakra-ui/react'
import { RUNS_ON } from '@/data/self-host/self-host'
import { RailCard } from './rail-card'

/** What a server needs to run the studio, as a few chips. */
export function RunsOnCard() {
  return (
    <RailCard title="Runs on">
      <Wrap spacing="6px">
        {RUNS_ON.map((spec) => (
          <Box
            as="span"
            key={spec}
            px="sm"
            py="3px"
            borderRadius="md"
            bg="surface.subtle"
            borderWidth="1px"
            borderColor="border.subtle"
            fontFamily="mono"
            fontSize="11.5px"
            color="ink.subtle"
          >
            {spec}
          </Box>
        ))}
      </Wrap>
    </RailCard>
  )
}
