'use client'

import { Box } from '@chakra-ui/react'
import type { Feature } from '@/data/features/feature'

interface Props {
  feature: Feature
  isSelected: boolean
  onSelect: () => void
}

/** One of the hero's tabs: white while its part is shown. */
export function ProductTab({ feature, isSelected, onSelect }: Props) {
  return (
    <Box
      as="button"
      role="tab"
      id={`product-tab-${feature.section}`}
      aria-selected={isSelected}
      aria-controls="product-window"
      onClick={onSelect}
      flexShrink={0}
      h="36px"
      px="md"
      borderRadius="full"
      fontSize="14.5px"
      fontWeight={500}
      color={isSelected ? '#111' : 'whiteAlpha.900'}
      bg={isSelected ? 'white' : 'transparent'}
      transition="background 160ms ease, color 160ms ease"
      _hover={{ bg: isSelected ? 'white' : 'whiteAlpha.200' }}
    >
      {feature.label}
    </Box>
  )
}
