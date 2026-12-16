import type { ReactNode } from 'react'
import { Box, Grid, HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface DocumentBlockProps {
  /** In the gutter, such as the block's place in a list. */
  marker?: ReactNode
  /** Shown while the block is hovered or being written in: move, remove and the like. */
  toolbar?: ReactNode
  children: ReactNode
}

/** One item in a list written into the document, such as a task: a gutter beside it, a hairline above it, and its
 *  tools at hand only while it is being worked on. Devices with no hover always show them. */
export function DocumentBlock({ marker, toolbar, children }: DocumentBlockProps) {
  return (
    <Grid
      role="group"
      position="relative"
      templateColumns="28px minmax(0, 1fr)"
      columnGap="sm"
      py="md"
      borderTop="1px solid"
      borderColor="border.subtle"
    >
      <Text variant="mono" fontSize="12px" color="ink.faint" pt="xs">
        {marker}
      </Text>
      <Box minW={0} display="flex" flexDirection="column" gap="xs">
        {children}
      </Box>
      {toolbar && (
        <HStack
          spacing="none"
          position="absolute"
          top="sm"
          right="none"
          p="xs"
          bg="surface.raised"
          borderRadius="md"
          boxShadow="sm"
          opacity={0}
          transition="opacity 120ms ease"
          _groupHover={{ opacity: 1 }}
          _groupFocusWithin={{ opacity: 1 }}
          sx={{ '@media (hover: none)': { opacity: 1 } }}
        >
          {toolbar}
        </HStack>
      )}
    </Grid>
  )
}
