import type { ThreatRef } from './threat-ref'
import type { FixGroup } from './fix-groups'
import { SEVERITY_LOOK } from './severity-look'

/** A fix as a threat handed to the security teammate's chat. */
export function toThreatRef(group: FixGroup): ThreatRef {
  const look = SEVERITY_LOOK[group.severity]
  return {
    key: group.key,
    title: group.title,
    severity: look.label,
    color: look.color,
    where: group.where,
    findingIds: group.findings.map((finding) => finding.id),
  }
}
