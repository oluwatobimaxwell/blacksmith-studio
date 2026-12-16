'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { MAKER } from '@/data/why/maker'

/** The maker's picture, round. */
export function MakerPortrait(props: BoxProps) {
  return (
    <Box
      as="img"
      src={MAKER.photo}
      alt={MAKER.name}
      boxSize={{ base: '56px', md: '64px' }}
      flexShrink={0}
      borderRadius="full"
      objectFit="cover"
      borderWidth="1px"
      borderColor="border.subtle"
      {...props}
    />
  )
}
