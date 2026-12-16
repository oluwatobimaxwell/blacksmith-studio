import type { Deployment } from '@blacksmith/api'
import type { BadgeIntent } from '@blacksmith/ui-kit'
import { deploymentStatus } from '@blacksmith/common/environments'
import type { PreviewStatusKey } from '@blacksmith/common/previews'

const INTENT: Partial<Record<PreviewStatusKey, BadgeIntent>> = {
  building: 'warning',
  live: 'success',
  failed: 'danger',
}

/** How a deploy step stands, as its card's status says it, in the words the Environments page uses: `isWorking`
 *  pulses its dot. */
export function deployStepBadge(deployment: Deployment | null): {
  label: string
  intent: BadgeIntent
  isWorking: boolean
} {
  const status = deploymentStatus(deployment)
  return { label: status.label, intent: INTENT[status.key] ?? 'neutral', isWorking: status.dot === 'working' }
}
