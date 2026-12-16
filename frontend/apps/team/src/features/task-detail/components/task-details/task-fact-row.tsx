import type { ReactNode } from 'react'
import { Box, Grid } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** One fact of the ticket in its panel: its name, small and quiet, and its value level with it, every row as tall as
 *  the next whatever the value is, a face, a badge or a word. */
export function TaskFactRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Grid templateColumns="88px minmax(0, 1fr)" alignItems="center" columnGap="md" minH="36px">
      <Box as="dt">
        <Text as="span" fontSize="12.5px" color="ink.faint">
          {label}
        </Text>
      </Box>
      <Box as="dd" m={0} fontSize="13px" color="ink" minW={0}>
        {children}
      </Box>
    </Grid>
  )
}
