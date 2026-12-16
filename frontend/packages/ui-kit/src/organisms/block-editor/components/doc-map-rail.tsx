import { useState } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import type { DocMapState } from '../use-doc-map'
import { docMapDashWidth } from '../utils/doc-map-sizes'
import { DocMapHeader } from './doc-map-header'
import { DocMapList } from './doc-map-list'

/** The doc's map at its edge: a dash per heading, the one being read brighter. Pointing at it (or tabbing to it) opens
 *  the headings by name. */
export function DocMapRail({ map }: { map: DocMapState }) {
  const [isOpen, setOpen] = useState(false)
  return (
    <Box
      position="absolute"
      left="sm"
      top="50%"
      transform="translateY(-50%)"
      zIndex={2}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <VStack align="flex-start" spacing="6px" py="sm" px="xs" tabIndex={0} aria-label="Contents" role="button">
        {map.headings.map((heading) => (
          <Box
            key={heading.id}
            h="2px"
            w={docMapDashWidth(heading.level)}
            borderRadius="full"
            bg={heading.id === map.activeId ? 'ink' : 'ink.faint'}
            opacity={heading.id === map.activeId ? 1 : 0.6}
            transition="background 160ms, opacity 160ms"
          />
        ))}
      </VStack>
      {isOpen && (
        <Box
          position="absolute"
          left={0}
          top="50%"
          transform="translateY(-50%)"
          w="240px"
          maxH="60vh"
          overflowY="auto"
          p="xs"
          bg="surface.raised"
          border="1px solid"
          borderColor="border.subtle"
          borderRadius="lg"
          boxShadow="lg"
        >
          <DocMapHeader map={map} />
          <DocMapList map={map} />
        </Box>
      )}
    </Box>
  )
}
