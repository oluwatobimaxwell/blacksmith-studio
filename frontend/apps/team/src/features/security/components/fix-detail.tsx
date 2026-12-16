import { VStack } from '@chakra-ui/react'
import { Accordion, CopyButton, Flex, Text } from '@blacksmith/ui-kit'
import type { FixGroup } from '../utils'
import { AdvisoryItem } from './advisory-item'

/** The body of an opened fix: why it was muted, if it was and someone said; where; then every issue it clears, the
 *  first opened. */
export function FixDetail({ group }: { group: FixGroup }) {
  return (
    <VStack align="stretch" spacing="md" w="full">
      {group.mutedNote && (
        <Text fontSize="13px" color="ink.muted">
          <Text as="span" fontWeight={600} color="ink">
            Muted:{' '}
          </Text>
          {group.mutedNote}
        </Text>
      )}
      <Flex align="center" justify="space-between" gap="sm" p="sm" borderRadius="md" bg="surface.sunken">
        <Text variant="mono" fontSize="12px" color="ink.muted" noOfLines={2}>
          {group.where}
        </Text>
        {group.target && (
          <CopyButton value={`${group.title}@${group.target}`} label={`Copy ${group.title}@${group.target}`} />
        )}
      </Flex>
      {group.kind === 'secret' && (
        <Text fontSize="13px" color="ink.muted">
          Anyone who could read this repository could read it. Revoke it where it was made, give the code a new one
          through its settings, then remove it from the history so old commits no longer hold it.
        </Text>
      )}
      <Accordion allowMultiple defaultIndex={[0]}>
        {group.findings.map((finding) => (
          <AdvisoryItem key={finding.id} finding={finding} />
        ))}
      </Accordion>
    </VStack>
  )
}
