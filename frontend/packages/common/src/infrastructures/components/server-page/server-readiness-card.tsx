import type { Machine } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { Checklist } from '../../../checklist'
import { FoldingGroup } from '../../../folding-group'
import { machineReadiness } from '../../../machines/utils/machine-copy'

/** Whether previews can be served from the server, where it stands in a word at the heading's end, and what to fix for
 *  each check that fails. */
export function ServerReadinessCard({ machine }: { machine: Machine }) {
  const readiness = machineReadiness(machine)
  return (
    <FoldingGroup
      label="Previews"
      isOnPage
      action={
        <Text as="span" fontSize="13px" color={readiness.intent === 'success' ? 'success' : 'ink.muted'}>
          {readiness.label}
        </Text>
      }
    >
      <Checklist checks={readiness.checks} />
    </FoldingGroup>
  )
}
