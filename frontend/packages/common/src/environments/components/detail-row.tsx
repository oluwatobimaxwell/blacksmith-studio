import type { ReactNode } from 'react'
import { Box, Grid, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  label: string
  /** Under the label: what it is for, in a line. */
  description?: string
  /** How wide the label's column is; the value takes the rest of the row. */
  labelW?: string
  children: ReactNode
}

/** One fact or setting in a list of them: its label on the left, its value given the rest of the row. Stacked on a
 *  narrow screen. */
export function DetailRow({ label, description, labelW = '96px', children }: Props) {
  return (
    <Grid
      templateColumns={{ base: '1fr', sm: `${labelW} 1fr` }}
      gap={{ base: 'xs', sm: 'lg' }}
      py="sm"
      alignItems={description ? 'start' : 'baseline'}
    >
      <VStack align="flex-start" spacing="2px">
        <Text
          fontSize={description ? '13.5px' : '12.5px'}
          fontWeight={description ? 600 : 400}
          color={description ? 'ink' : 'ink.muted'}
        >
          {label}
        </Text>
        {description && (
          <Text fontSize="12.5px" color="ink.muted">
            {description}
          </Text>
        )}
      </VStack>
      <Box minW={0}>{children}</Box>
    </Grid>
  )
}
