'use client'

import { Box, HStack, VStack, type StackProps } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { MakerPortrait } from '@/components/shared'
import { MAKER } from '@/data/why/maker'

/** Who wrote a post, small: their picture, name and role. */
export function PostAuthor(props: StackProps) {
  return (
    <HStack spacing="sm" {...props}>
      <MakerPortrait boxSize="40px" />
      <VStack align="flex-start" spacing={0}>
        <Box
          as="a"
          href={MAKER.profileUrl}
          target="_blank"
          rel="noreferrer"
          fontSize="14.5px"
          fontWeight={500}
          color="ink"
          _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
        >
          {MAKER.name}
        </Box>
        <Text fontSize="13px" color="ink.muted">
          {MAKER.role}
        </Text>
      </VStack>
    </HStack>
  )
}
