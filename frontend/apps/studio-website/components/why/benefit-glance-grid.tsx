'use client'

import { SimpleGrid } from '@chakra-ui/react'
import { BENEFITS } from '@/data/why/benefits'
import { BenefitCard } from './benefit-card'

/** The four benefits side by side under the page's title, each leading down to its part. */
export function BenefitGlanceGrid() {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing="md" mx={{ base: 0, xl: '-60px' }}>
      {BENEFITS.map((benefit) => (
        <BenefitCard key={benefit.part} benefit={benefit} />
      ))}
    </SimpleGrid>
  )
}
