import { VStack } from '@chakra-ui/react'
import { RecordList, SelectField, Skeleton, Text } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '../../../../folding-group'
import type { PlacementsCardModel } from '../hooks/use-placements-card'
import { ServicePlacementRow } from './service-placement-row'

/** Each service that keeps data under a folding heading, with the server it runs on to pick from, for one environment
 *  deploying here; a line under each while it moves, or when it must stay on the main server. */
export function ServicePlacements({ card }: { card: PlacementsCardModel }) {
  if (!card.isShown) return null
  return (
    <FoldingGroup
      label="Where services run"
      isOnPage
      action={
        card.environments.length > 1 && (
          <SelectField
            aria-label="Environment"
            size="sm"
            w="200px"
            value={card.environmentId}
            onChange={(event) => card.pick(event.target.value)}
          >
            {card.environments.map((each) => (
              <option key={each.id} value={each.id}>
                {each.name}
              </option>
            ))}
          </SelectField>
        )
      }
    >
      <VStack align="stretch" spacing="xs">
        <Text fontSize="13px" color="ink.muted" pt="xs">
          A service that keeps data runs on one server, with its volumes. Moving it copies them over.
        </Text>
        {card.isLoading ? (
          <Skeleton h="60px" borderRadius="md" />
        ) : card.loadError ? (
          <Text fontSize="13px" color="danger">
            {card.loadError}
          </Text>
        ) : card.rows.length === 0 ? (
          <FoldingGroupEmpty>None of its services keeps data in a volume.</FoldingGroupEmpty>
        ) : (
          <RecordList
            items={card.rows}
            getItemKey={(row) => row.placement.service}
            renderItem={(row) => <ServicePlacementRow row={row} card={card} />}
            isOnPage
          />
        )}
      </VStack>
    </FoldingGroup>
  )
}
