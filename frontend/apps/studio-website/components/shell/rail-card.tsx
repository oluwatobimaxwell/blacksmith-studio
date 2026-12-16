'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { Kicker } from '@/components/shared'

/** One block of the rail: a small title in capitals, and what it holds, on a quiet card. */
export function RailCard({ title, children, ...rest }: { title?: string } & BoxProps) {
  return (
    <Box
      as="section"
      aria-label={title}
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="16px"
      p="md"
      {...rest}
    >
      {title && (
        <Kicker as="h2" display="block" fontSize="11px" color="ink.faint" mb="sm">
          {title}
        </Kicker>
      )}
      {children}
    </Box>
  )
}
