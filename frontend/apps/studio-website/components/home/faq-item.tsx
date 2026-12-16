'use client'

import { Box, Center } from '@chakra-ui/react'
import { Flex, Text } from '@ui-kit/atoms'
import { Plus } from 'lucide-react'
import type { FaqEntry } from '@/data/home/faq-entry'

/** One question that opens to its answer. A native disclosure, so it works before the page's script loads. */
export function FaqItem({ entry }: { entry: FaqEntry }) {
  return (
    <Box
      as="details"
      borderBottomWidth="1px"
      borderColor="border.subtle"
      sx={{
        '&[open] .faq-sign': { transform: 'rotate(45deg)' },
        '& summary::-webkit-details-marker': { display: 'none' },
      }}
    >
      <Flex
        as="summary"
        align="center"
        justify="space-between"
        gap="md"
        minH="64px"
        cursor="pointer"
        listStyleType="none"
        fontSize="16.5px"
        _hover={{ color: 'ink.subtle' }}
      >
        {entry.question}
        <Center className="faq-sign" flexShrink={0} color="ink.muted" transition="transform 160ms ease" aria-hidden>
          <Plus size={18} strokeWidth={1.75} />
        </Center>
      </Flex>
      <Text maxW="640px" pb="lg" fontSize="15.5px" lineHeight="1.65" color="ink.muted">
        {entry.answer}
      </Text>
    </Box>
  )
}
