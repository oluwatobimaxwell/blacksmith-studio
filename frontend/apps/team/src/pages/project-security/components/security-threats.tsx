import { Box, VStack } from '@chakra-ui/react'
import { ThreatList, ThreatsPlace } from '@/features/security'
import type { ThreatsListState } from '../hooks'
import { FixSelectionBar } from './fix-selection-bar'
import { ThreatItem } from './threat-item'

/** Under the radar: the threats of the tab shown by how bad, at the place picked on the radar or everywhere, or why
 *  there are none; while fixes are being picked, the bar that writes their tickets together, kept in view. */
export function SecurityThreats({ sections, tab, isLoading, empty, placeLabel, showAll, selection }: ThreatsListState) {
  return (
    <VStack align="stretch" spacing="xs">
      {placeLabel && <ThreatsPlace label={placeLabel} onShowAll={showAll} />}
      <ThreatList sections={sections} isLoading={isLoading} empty={empty}>
        {(row) => <ThreatItem key={row.group.key} row={row} tab={tab} selection={selection} />}
      </ThreatList>
      {selection.isPicking && (
        <Box position="sticky" bottom="md" bg="surface.canvas" borderRadius="md">
          <FixSelectionBar selection={selection} />
        </Box>
      )}
    </VStack>
  )
}
