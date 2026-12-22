import { RecordRow, SelectField } from '@blacksmith/ui-kit'
import type { PlacementsCardModel } from '../hooks/use-placements-card'
import { MoveLineText } from './move-line-text'

interface Props {
  row: PlacementsCardModel['rows'][number]
  card: PlacementsCardModel
}

/** One service that keeps data as a row of the page's list: its name, how a move of it stands, and the server it runs
 *  on to pick from at the end. */
export function ServicePlacementRow({ row, card }: Props) {
  const { placement, line, isLocked } = row
  return (
    <RecordRow
      isOnPage
      hasNestedControls
      title={placement.service}
      subtitle={line ? <MoveLineText line={line} /> : undefined}
      end={
        <SelectField
          aria-label={`Server ${placement.service} runs on`}
          size="sm"
          w={{ base: '160px', md: '220px' }}
          value={placement.moving_to ?? placement.machine ?? ''}
          isDisabled={isLocked}
          onChange={(event) => card.move(placement.service, event.target.value)}
        >
          {card.nodes.map((node) => (
            <option key={node.id} value={node.id}>
              {node.name}
            </option>
          ))}
        </SelectField>
      }
    />
  )
}
