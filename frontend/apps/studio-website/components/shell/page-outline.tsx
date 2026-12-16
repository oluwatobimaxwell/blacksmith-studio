'use client'

import { Box } from '@chakra-ui/react'
import { usePageOutline } from './hooks/use-page-outline'
import { OutlineLink } from './outline-link'
import { RailCard } from './rail-card'

/** "On this page": the page's sections, the one being read lit. Nothing on a page with too few to need it. */
export function PageOutline() {
  const outline = usePageOutline()
  if (outline.entries.length === 0) return null
  return (
    <RailCard title="On this page" as="nav">
      <Box maxH="40vh" overflowY="auto">
        {outline.entries.map((entry) => (
          <OutlineLink key={entry.id} entry={entry} isActive={entry.id === outline.active} />
        ))}
      </Box>
    </RailCard>
  )
}
