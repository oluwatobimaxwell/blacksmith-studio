import { Box, HStack } from '@chakra-ui/react'
import { Badge, RowItem } from '@blacksmith/ui-kit'
import type { AppRow } from '../utils'

/** One app: its icon, its name and what it is for, and whether it ships with Studio. */
export function AppRowItem({ app }: { app: AppRow }) {
  return (
    <HStack spacing="md" px="lg" py="sm">
      <Box color="ink.muted" flexShrink={0} w="16px">
        {app.icon}
      </Box>
      <RowItem
        flex={1}
        minW={0}
        title={app.label}
        subtitle={app.hint}
        titleSize="14px"
        subtitleSize="12.5px"
        end={app.isBuiltIn && <Badge intent="neutral">Built in</Badge>}
      />
    </HStack>
  )
}
