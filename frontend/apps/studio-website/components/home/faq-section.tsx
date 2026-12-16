'use client'

import { VStack } from '@chakra-ui/react'
import { PageSection, SectionHead } from '@/components/shared'
import { FAQ } from '@/data/home/faq'
import { HomeSection } from '@/lib/paths'
import { FaqItem } from './faq-item'

export function FaqSection() {
  return (
    <PageSection id={HomeSection.Questions}>
      <SectionHead title="Questions" mb={{ base: 'xl', md: 'xxl' }} />
      <VStack align="stretch" spacing={0} borderTopWidth="1px" borderColor="border.subtle">
        {FAQ.map((entry) => (
          <FaqItem key={entry.question} entry={entry} />
        ))}
      </VStack>
    </PageSection>
  )
}
