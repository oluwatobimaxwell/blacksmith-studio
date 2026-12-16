import { Box } from '@chakra-ui/react'
import type { DocMapState } from '../use-doc-map'
import { DocMapHeader } from './doc-map-header'
import { DocMapList } from './doc-map-list'

/** The doc's contents pinned open along its left side. */
export function DocMapSidebar({ map }: { map: DocMapState }) {
  return (
    <Box position="absolute" left={0} top={0} bottom={0} w="240px" overflowY="auto" px="sm" py="lg" zIndex={2}>
      <DocMapHeader map={map} />
      <DocMapList map={map} />
    </Box>
  )
}
