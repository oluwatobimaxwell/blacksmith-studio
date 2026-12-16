'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { PageSection, SectionHead, SectionLede } from '@/components/shared'
import { WAYS } from '@/data/home/ways'
import { HomeSection } from '@/lib/paths'
import { WayCard } from './way-card'

/** The three ways to use the studio, side by side. */
export function WaysSection() {
  return (
    <PageSection id={HomeSection.Ways}>
      <SectionHead title="Three ways to run it." />
      <SectionLede>
        The same studio each way: in our cloud today, on a machine of your own, or set up for you by us.
      </SectionLede>
      <SimpleGrid
        columns={{ base: 1, md: 3 }}
        spacing="md"
        mt={{ base: 'xl', md: 'xxl' }}
        mx={{ base: 0, xl: '-60px' }}
      >
        {WAYS.map((way) => (
          <WayCard key={way.name} way={way} />
        ))}
      </SimpleGrid>
    </PageSection>
  )
}
