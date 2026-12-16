'use client'

import { Box, SimpleGrid } from '@chakra-ui/react'
import { PageSection, PointItem, SectionHead, SectionLede, TerminalBlock } from '@/components/shared'
import { RUNNING_IT, UPGRADE_COMMAND } from '@/data/self-host/self-host'
import { pointColumns } from '@/lib/point-columns'

export function RunningItSection() {
  return (
    <PageSection id="running">
      <SectionHead title="Easy to keep running." />
      <SectionLede>Versioned releases, one command to upgrade, and nothing that reports back to us.</SectionLede>
      <SimpleGrid
        as="ul"
        columns={{ base: 1, md: pointColumns(RUNNING_IT.length) }}
        spacing="xl"
        mt={{ base: 'xl', md: 'xxl' }}
      >
        {RUNNING_IT.map((point) => (
          <PointItem key={point.title} point={point} />
        ))}
      </SimpleGrid>
      <Box mt="xxl" maxW="560px">
        <TerminalBlock command={UPGRADE_COMMAND} />
      </Box>
    </PageSection>
  )
}
