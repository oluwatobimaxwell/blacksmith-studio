'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { ArrowLink, HubDiagramFrame, PageSection, PointItem, SectionHead, SectionLede } from '@/components/shared'
import { SELF_HOST_PROMISES } from '@/data/self-host/self-host'
import { HomeSection, Path } from '@/lib/paths'

/** Running it yourself: what connects to it, and why that is safe. */
export function SelfHostSection() {
  return (
    <PageSection id={HomeSection.SelfHost}>
      <SectionHead title="Free on a machine of your own." />
      <SectionLede>
        One command installs the studio on your own machine or a cloud server of yours. Your code, your keys and your
        data stay with you.
      </SectionLede>
      <HubDiagramFrame mt={{ base: 'xl', md: 'xxl' }} />
      <SimpleGrid as="ul" columns={{ base: 1, md: 3 }} spacing="xl" mt={{ base: 'xl', md: 'xxl' }}>
        {SELF_HOST_PROMISES.map((point) => (
          <PointItem key={point.title} point={point} />
        ))}
      </SimpleGrid>
      <ArrowLink href={Path.SelfHost} mt="xl">
        Learn about self-hosting
      </ArrowLink>
    </PageSection>
  )
}
