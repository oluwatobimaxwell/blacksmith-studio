'use client'

import { Box, HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { ArrowUpRight } from 'lucide-react'
import type { TermEntry } from '@/data/blog/term'

/** The term picked: what it means, and where to read about it properly. */
export function TermCard({ term }: { term: TermEntry }) {
  return (
    <Box
      p={{ base: 'md', md: 'lg' }}
      borderRadius="16px"
      borderWidth="1px"
      borderColor="border"
      bg="surface.paper"
      aria-live="polite"
    >
      <Text fontSize="16px" fontWeight={500} color="ink">
        {term.name}
      </Text>
      <Text mt="xs" fontSize="15px" lineHeight="1.6" color="ink.muted">
        {term.definition}
      </Text>
      <HStack
        as="a"
        href={term.href}
        target="_blank"
        rel="noopener noreferrer"
        mt="md"
        spacing="6px"
        display="inline-flex"
        fontSize="14px"
        fontWeight={500}
        color="ink"
        _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
      >
        <Text as="span">Read about it on {term.source}</Text>
        <ArrowUpRight size={15} aria-hidden />
      </HStack>
    </Box>
  )
}
