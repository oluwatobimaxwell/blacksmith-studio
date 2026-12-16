import type { SecurityFinding as ApiFinding } from '@blacksmith/api'
import type { SecurityFinding } from './security-finding'

interface FindingLocation {
  path?: string
  line?: number
  package?: string
  version?: string
  fixed_in?: string[]
  aliases?: string[]
  environment?: string
  service?: string
  fix?: string
  docs?: string
}

/** A finding from the API as the map and the list draw it. */
export function toPageFinding(finding: ApiFinding): SecurityFinding {
  const location = (finding.location ?? {}) as FindingLocation
  return {
    id: finding.id,
    kind: finding.kind,
    severity: finding.severity,
    title: finding.title,
    description: finding.description,
    path: location.path ?? '',
    environment: location.environment ?? '',
    service: location.service ?? '',
    fix: location.fix ?? '',
    docs: location.docs ?? '',
    line: location.line ?? null,
    package: location.package ?? '',
    version: location.version ?? '',
    fixedIn: location.fixed_in ?? [],
    aliases: location.aliases ?? [],
    fixedAt: finding.fixed_at,
    rule: finding.rule,
    ticket: finding.fix_ticket ?? null,
    mutedNote: finding.muted_note ?? '',
  }
}
