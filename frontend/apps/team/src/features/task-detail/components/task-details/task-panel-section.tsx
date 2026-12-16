import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** One section of the ticket's panel, under its name, so every section of it starts alike. */
export function TaskPanelSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box as="section" aria-label={title}>
      <Text as="h3" variant="eyebrow" color="ink.faint" mb="sm">
        {title}
      </Text>
      {children}
    </Box>
  )
}
