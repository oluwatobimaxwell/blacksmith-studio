import { ShieldAlert, Ticket, VolumeX } from 'lucide-react'
import { securityStepText, type SecurityStep } from '@blacksmith/common'
import type { FixTab } from '@/features/security/utils'
import type { ChatWorkArea } from '../../chat-work/utils/chat-work'
import { countSummary } from '../../chat-work/utils/count-summary'
import type { HandedThreat } from './handed-threats'

/** The chat's security work as a section of its details: the threats handed to it, a fixed or muted one only marked
 *  so, then the findings its agent muted or wrote a fix ticket for, each opened in the Security tab, a muted one from
 *  its Muted list. */
export function securityWork(
  handed: readonly HandedThreat[],
  actions: readonly { id: string; step: SecurityStep }[],
  open: ((key: string, list?: FixTab) => void) | null,
): ChatWorkArea {
  const opener = (key: string | undefined, list?: FixTab) => (key && open ? () => open(key, list) : undefined)
  return {
    id: 'security',
    label: 'Security',
    summary: countSummary([
      [handed.length, 'threat'],
      [actions.length, 'action'],
    ]),
    items: [
      ...handed.map(({ threat, isOpen }) => ({
        key: threat.key,
        icon: <ShieldAlert size={15} />,
        label: threat.title,
        meta: isOpen ? threat.severity : 'Fixed or muted',
        open: isOpen ? opener(threat.key) : undefined,
      })),
      ...actions.map(({ id, step }) => {
        const isMute = step.tool === 'mute_security_findings'
        return {
          key: id,
          icon: isMute ? <VolumeX size={15} /> : <Ticket size={15} />,
          label: securityStepText(step),
          open: opener(step.findingIds[0], isMute ? 'muted' : undefined),
        }
      }),
    ],
  }
}
