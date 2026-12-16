'use client'

import { Box, Center } from '@chakra-ui/react'
import { ArrowRight } from 'lucide-react'
import { GlassPill } from '@/components/shared'
import type { Feature } from '@/data/features/feature'
import { ProductTab } from './product-tab'

interface Props {
  features: Feature[]
  index: number
  onSelect: (index: number) => void
  onNext: () => void
}

/** The hero's tabs, one per feature, in a frosted pill, and an arrow to the next. */
export function ProductTabBar({ features, index, onSelect, onNext }: Props) {
  return (
    <Box display="flex" justifyContent="center" gap="sm" px="md">
      <GlassPill role="tablist" aria-label="Parts of the studio" spacing="2px" p="5px" overflowX="auto" maxW="full">
        {features.map((feature, tabIndex) => (
          <ProductTab
            key={feature.section}
            feature={feature}
            isSelected={tabIndex === index}
            onSelect={() => onSelect(tabIndex)}
          />
        ))}
      </GlassPill>
      <GlassPill
        as="button"
        onClick={onNext}
        aria-label="Next part"
        flexShrink={0}
        boxSize="46px"
        justify="center"
        _hover={{ bg: 'rgba(40,40,40,0.7)' }}
      >
        <Center>
          <ArrowRight size={18} aria-hidden />
        </Center>
      </GlassPill>
    </Box>
  )
}
