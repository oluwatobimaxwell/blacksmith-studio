'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { PageSection, PointItem, SectionHead, SectionLede, WallpaperFrame } from '@/components/shared'
import { WhyPart } from '@/data/why/why-part'
import { CONTEXT_STEPS } from '@/data/diagrams/context-flow'
import { Wallpaper } from '@/lib/backdrops'
import { ContextDiagram } from './context-diagram'

/** How the shared context works: the diagram, animated, and the same in three steps of words. */
export function ContextSection() {
  return (
    <PageSection id={WhyPart.Context}>
      <SectionHead title="One shared context, gathered for every ticket." />
      <SectionLede>
        Every person, and the agent in every chat, works from the same context. For each ticket, the agent gathers what
        the work needs from it, writes the change, and the checks run before anyone merges.
      </SectionLede>
      <WallpaperFrame
        wallpaper={Wallpaper.Violet}
        display={{ base: 'none', md: 'block' }}
        mt={{ base: 'xl', md: 'xxl' }}
        px="xl"
        py="xl"
      >
        <ContextDiagram />
      </WallpaperFrame>
      <SimpleGrid as="ul" columns={{ base: 1, md: 3 }} spacing="xl" mt={{ base: 'xl', md: 'xxl' }}>
        {CONTEXT_STEPS.map((point) => (
          <PointItem key={point.title} point={point} />
        ))}
      </SimpleGrid>
    </PageSection>
  )
}
