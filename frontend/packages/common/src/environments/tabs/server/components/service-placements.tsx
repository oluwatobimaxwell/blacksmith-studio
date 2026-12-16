import { HStack, VStack } from '@chakra-ui/react'
import { Divider, SelectField, Skeleton, Surface, Text } from '@blacksmith/ui-kit'
import type { PlacementsCardModel } from '../hooks/use-placements-card'
import { MoveLineText } from './move-line-text'

/** Each service that keeps data, with the server it runs on to pick from, for one environment deploying here; a line
 *  under it while it moves, or when it must stay on the main server. */
export function ServicePlacements({ card }: { card: PlacementsCardModel }) {
  if (!card.isShown) return null
  return (
    <Surface borderRadius="xl" p={{ base: 'md', md: 'lg' }}>
      <VStack align="stretch" spacing="md">
        <HStack justify="space-between" align="flex-start" spacing="md">
          <VStack align="stretch" spacing="2px">
            <Text fontSize="14px" fontWeight={600} color="ink">
              Where services run
            </Text>
            <Text fontSize="13px" color="ink.muted">
              A service that keeps data runs on one server, with its volumes. Moving it copies them over.
            </Text>
          </VStack>
          {card.environments.length > 1 && (
            <SelectField
              label="Environment"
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
          )}
        </HStack>
        <Divider />
        {card.isLoading ? (
          <Skeleton h="60px" borderRadius="md" />
        ) : card.loadError ? (
          <Text fontSize="13px" color="danger">
            {card.loadError}
          </Text>
        ) : card.rows.length === 0 ? (
          <Text fontSize="13px" color="ink.muted">
            None of its services keeps data in a volume.
          </Text>
        ) : (
          card.rows.map(({ placement, line, isLocked }) => (
            <VStack key={placement.service} align="stretch" spacing="xs">
              <HStack justify="space-between" spacing="md">
                <Text fontSize="13px" fontWeight={500} fontFamily="mono" color="ink">
                  {placement.service}
                </Text>
                <SelectField
                  aria-label={`Server ${placement.service} runs on`}
                  size="sm"
                  w="220px"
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
              </HStack>
              <MoveLineText line={line} />
            </VStack>
          ))
        )}
      </VStack>
    </Surface>
  )
}
