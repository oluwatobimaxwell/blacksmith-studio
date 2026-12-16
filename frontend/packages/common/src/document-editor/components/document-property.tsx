import type { ReactNode } from 'react'
import { Box, Grid } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface DocumentPropertyProps {
  icon: ReactNode
  label: string
  children: ReactNode
}

/** One fact about the document: a quiet label with its icon, and the value beside it. */
export function DocumentProperty({ icon, label, children }: DocumentPropertyProps) {
  return (
    <Grid
      templateColumns={{ base: '1fr', sm: '140px minmax(0, 1fr)' }}
      alignItems="center"
      columnGap="md"
      rowGap="xs"
      minH="36px"
    >
      <Flex as="dt" align="center" gap="sm" color="ink.muted">
        <Box as="span" display="inline-flex" color="ink.faint">
          {icon}
        </Box>
        <Text fontSize="13px" color="inherit">
          {label}
        </Text>
      </Flex>
      <Box as="dd" minW={0}>
        {children}
      </Box>
    </Grid>
  )
}
