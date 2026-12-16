import { HStack, VStack } from '@chakra-ui/react'
import { ActionDockToggle, Button, Tooltip } from '@blacksmith/ui-kit'
import { LocateFixed, Map as MapIcon } from 'lucide-react'
import { BoardMap } from './board-map'
import { CornerPanel } from './corner-panel'
import { useMapCorner } from './hooks/use-map-corner'

/** The board's bottom right corner: its map when shown, over its zoom, a way to centre the board and the map's
 *  button. */
export function BoardMapCorner() {
  const corner = useMapCorner()
  return (
    <VStack position="absolute" bottom="lg" right="lg" zIndex="docked" align="flex-end" spacing="xs">
      {corner.isMapOpen && (
        <CornerPanel>
          <BoardMap />
        </CornerPanel>
      )}
      <CornerPanel>
        <HStack spacing="2px">
          <Tooltip label="Full size ⇧0" openDelay={200}>
            <Button
              size="sm"
              variant="subtle"
              minW="52px"
              sx={{ fontVariantNumeric: 'tabular-nums' }}
              onClick={corner.toFullSize}
            >
              {corner.zoom}%
            </Button>
          </Tooltip>
          <ActionDockToggle
            icon={LocateFixed}
            label="Centre the board"
            tooltip="Centre the board ⇧1"
            isPressed={false}
            onClick={corner.centre}
          />
          <ActionDockToggle
            icon={MapIcon}
            label="Board map"
            tooltip={corner.isMapOpen ? 'Hide the map' : 'Show the map'}
            isPressed={corner.isMapOpen}
            onClick={corner.toggleMap}
          />
        </HStack>
      </CornerPanel>
    </VStack>
  )
}
