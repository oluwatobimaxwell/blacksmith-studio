'use client'

import { Box, VStack, type BoxProps } from '@chakra-ui/react'
import { Children, type ReactNode } from 'react'
import { Kicker } from './kicker'

/** The foot of a post's or an episode's page: a quiet heading over a list of rows leading to the others. */
export function MoreList({ title, children, ...rest }: { title: string; children: ReactNode } & BoxProps) {
  return (
    <Box {...rest}>
      <Kicker fontSize="12px" color="ink.faint">
        {title}
      </Kicker>
      <VStack as="ul" listStyleType="none" align="stretch" spacing="xs" mt="md">
        {Children.map(children, (row) => (
          <Box as="li">{row}</Box>
        ))}
      </VStack>
    </Box>
  )
}
