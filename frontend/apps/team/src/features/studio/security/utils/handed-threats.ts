import { fixNames, type FixGroup, type ThreatRef } from '@/features/security/utils'

/** A threat handed to the chat, and whether it is still there to fix. */
export interface HandedThreat {
  threat: ThreatRef
  isOpen: boolean
}

/** The threats handed to the chat, each marked by whether a fix left to do still names it. */
export function handedThreats(threats: readonly ThreatRef[], openGroups: readonly FixGroup[]): HandedThreat[] {
  return threats.map((threat) => ({ threat, isOpen: openGroups.some((group) => fixNames(group, threat.key)) }))
}
