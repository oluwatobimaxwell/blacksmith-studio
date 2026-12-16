'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { PageSection, SectionHead, SectionLede } from '@/components/shared'
import { SETUP_STEPS } from '@/data/self-host/self-host'
import { SetupStepItem } from './setup-step-item'

/** The setup page a fresh install opens on, every step in order. */
export function SetupSection() {
  return (
    <PageSection id="setup">
      <SectionHead title="A setup page does the rest." />
      <SectionLede>
        The installer prints an address. Open it and the setup page takes you through each step, saving as it goes, so
        you can stop and come back.
      </SectionLede>
      <SimpleGrid as="ol" columns={{ base: 1, md: 2 }} spacingX="xl" spacingY="lg" mt={{ base: 'xl', md: 'xxl' }}>
        {SETUP_STEPS.map((step, index) => (
          <SetupStepItem key={step.title} step={step} position={index + 1} />
        ))}
      </SimpleGrid>
    </PageSection>
  )
}
