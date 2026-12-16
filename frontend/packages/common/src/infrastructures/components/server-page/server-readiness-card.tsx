import { Globe } from 'lucide-react'
import type { Machine } from '@blacksmith/api'
import { Badge, SettingsCard } from '@blacksmith/ui-kit'
import { Checklist } from '../../../checklist'
import { machineReadiness } from '../../../machines/utils/machine-copy'

/** Whether previews can be served from the server, where it stands in a word, and what to fix for each check that
 *  fails. */
export function ServerReadinessCard({ machine }: { machine: Machine }) {
  const readiness = machineReadiness(machine)
  return (
    <SettingsCard
      icon={<Globe size={16} aria-hidden />}
      title="Previews"
      action={<Badge intent={readiness.intent}>{readiness.label}</Badge>}
    >
      <Checklist checks={readiness.checks} />
    </SettingsCard>
  )
}
