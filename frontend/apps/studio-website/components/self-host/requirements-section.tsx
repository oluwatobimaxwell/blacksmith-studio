'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { PageSection, PointItem, SectionHead, SectionLede } from '@/components/shared'
import { REQUIREMENTS } from '@/data/self-host/self-host'

export function RequirementsSection() {
  return (
    <PageSection id="requirements">
      <SectionHead title="What you need." />
      <SectionLede>
        A server of your own, and an account with each service the studio uses, all in your name.
      </SectionLede>
      <SimpleGrid as="ul" columns={{ base: 1, md: 3 }} spacingX="xl" spacingY="xl" mt={{ base: 'xl', md: 'xxl' }}>
        {REQUIREMENTS.map((requirement) => (
          <PointItem
            key={requirement.title}
            point={requirement}
            tag={requirement.isOptional ? 'Optional' : undefined}
          />
        ))}
      </SimpleGrid>
    </PageSection>
  )
}
