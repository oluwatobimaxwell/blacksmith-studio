import { Box } from '@chakra-ui/react'
import type { DocMapState } from '../use-doc-map'
import { DocMapRail } from './doc-map-rail'
import { DocMapSidebar } from './doc-map-sidebar'

/** A doc's map, over the left of the view it scrolls in: dashes at the edge, or its contents pinned open. Wide views
 *  only, and only once the doc has a heading. Made with `useDocMap`. */
export function DocMap({ map }: { map: DocMapState }) {
  if (map.headings.length === 0) return null
  return (
    <Box display={{ base: 'none', lg: 'block' }}>
      {map.isSidebarShown ? <DocMapSidebar map={map} /> : <DocMapRail map={map} />}
    </Box>
  )
}
