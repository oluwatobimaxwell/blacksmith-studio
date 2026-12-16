'use client'

import { Box } from '@chakra-ui/react'
import type { OutlineEntry } from './hooks/use-page-outline'

/** One section in the rail's outline, its rule lit while it is being read. */
export function OutlineLink({ entry, isActive }: { entry: OutlineEntry; isActive: boolean }) {
  return (
    <Box
      as="a"
      href={`#${entry.id}`}
      display="block"
      py="6px"
      pl="sm"
      borderLeftWidth="2px"
      borderColor={isActive ? 'ink' : 'border.subtle'}
      fontSize="13px"
      lineHeight="1.4"
      color={isActive ? 'ink' : 'ink.muted'}
      aria-current={isActive ? 'location' : undefined}
      transition="color 160ms ease, border-color 160ms ease"
      _hover={{ color: 'ink' }}
    >
      {entry.title}
    </Box>
  )
}
