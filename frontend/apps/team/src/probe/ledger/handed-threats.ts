import { fixGroups, toPageFinding, toThreatRef } from '@/features/security/utils'
import { threatsMessage } from '@/features/studio/composer/utils/threats-message'
import { LEDGER_FINDINGS } from './security'

/** A message handing the threats that fix `findingIds` to a chat, as dropping them on it writes it. */
export function handedThreatsMessage(findingIds: string[], text: string): string {
  const groups = fixGroups(LEDGER_FINDINGS.map(toPageFinding))
  const named = groups.filter((group) => group.findings.some((finding) => findingIds.includes(finding.id)))
  return threatsMessage(named.map(toThreatRef), text)
}
