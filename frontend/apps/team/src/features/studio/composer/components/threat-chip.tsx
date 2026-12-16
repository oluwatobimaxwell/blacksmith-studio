import { Box } from '@chakra-ui/react'
import pluralize from 'pluralize'
import { Text } from '@blacksmith/ui-kit'
import { ChipOpener } from './chip-opener'
import { ComposerChip } from './composer-chip'
import type { ThreatRef } from '@/features/security/utils'

interface Props {
  threat: ThreatRef
  onRemove: () => void
  /** Opens it in the Security center's drawer. */
  onOpen: () => void
}

/** A threat from the Security center waiting to go with the next message: how bad, what it is, and where. Pressed, it
 *  opens in the Security center's drawer. */
export function ThreatChip({ threat, onRemove, onOpen }: Props) {
  const count = threat.findingIds.length
  return (
    <ComposerChip
      tooltip={`${threat.title} in ${threat.where}${count > 1 ? `, ${pluralize('issue', count, true)}` : ''}`}
      onRemove={onRemove}
      removeLabel={`Remove threat ${threat.title}`}
    >
      <ChipOpener onOpen={onOpen} label={`Open threat ${threat.title}`}>
        <Box aria-hidden flexShrink={0} w="6px" h="6px" borderRadius="full" bg={threat.color} />
        <Text as="span" className="chip-name" fontSize="12px" color="ink" noOfLines={1} minW={0}>
          {threat.title}
        </Text>
      </ChipOpener>
    </ComposerChip>
  )
}
