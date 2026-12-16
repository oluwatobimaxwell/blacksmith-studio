'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { PageSection, PointItem } from '@/components/shared'
import { WhyPart } from '@/data/why/why-part'
import { MODEL_INPUTS } from '@/data/why/model-benefit'
import { ModelBenefitCard } from './model-benefit-card'

/** The model the studio runs on, and what the studio gives it and checks it with. */
export function ModelSection() {
  return (
    <PageSection id={WhyPart.DeepSeek}>
      <ModelBenefitCard />
      <SimpleGrid as="ul" columns={{ base: 1, md: 3 }} spacing="xl" mt={{ base: 'xl', md: 'xxl' }}>
        {MODEL_INPUTS.map((point) => (
          <PointItem key={point.title} point={point} />
        ))}
      </SimpleGrid>
    </PageSection>
  )
}
