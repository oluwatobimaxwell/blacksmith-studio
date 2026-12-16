'use client'

import { Box, type BoxProps, Grid, HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { Check, X } from 'lucide-react'
import { FRICTION_ROWS } from '@/data/why/friction-rows'

/** AI work alone in a chat beside AI work in the studio, one way it goes per row. */
export function FrictionTable(props: BoxProps) {
  return (
    <Box
      {...props}
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="20px"
      overflow="hidden"
      bg="surface.paper"
    >
      <Grid
        templateColumns={{ base: '1fr', md: '1fr 1fr' }}
        px="lg"
        py="md"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        display={{ base: 'none', md: 'grid' }}
      >
        <Text fontSize="13px" fontWeight={500} color="ink.faint">
          Each person with their own AI
        </Text>
        <Text fontSize="13px" fontWeight={500}>
          Your team in Blacksmith Studio
        </Text>
      </Grid>
      {FRICTION_ROWS.map((row) => (
        <Grid
          key={row.alone}
          templateColumns={{ base: '1fr', md: '1fr 1fr' }}
          gap={{ base: 'xs', md: 'lg' }}
          px="lg"
          py="md"
          borderTopWidth="1px"
          borderColor="border.subtle"
          _first={{ borderTopWidth: { base: 0, md: '1px' } }}
        >
          <HStack align="start" spacing="sm" color="ink.faint">
            <Box mt="3px" flexShrink={0}>
              <X size={15} aria-hidden />
            </Box>
            <Text fontSize="15px" lineHeight="1.5" color="ink.muted">
              {row.alone}
            </Text>
          </HStack>
          <HStack align="start" spacing="sm" color="success">
            <Box mt="3px" flexShrink={0}>
              <Check size={15} aria-hidden />
            </Box>
            <Text fontSize="15px" lineHeight="1.5">
              {row.studio}
            </Text>
          </HStack>
        </Grid>
      ))}
    </Box>
  )
}
