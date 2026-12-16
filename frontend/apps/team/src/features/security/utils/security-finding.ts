import type { FixTicket, SecurityFindingKindEnum, SeverityEnum } from '@blacksmith/api'

export type FindingSeverity = SeverityEnum

/** One finding, as the map and the list draw it. */
export interface SecurityFinding {
  id: string
  kind: SecurityFindingKindEnum
  severity: FindingSeverity
  title: string
  description: string
  /** The file it is in: a lockfile for a package, the code for a secret; empty for live infrastructure. */
  path: string
  /** The deployed environment it was found in, and the service there: live infrastructure only. */
  environment: string
  service: string
  /** What to change, in a line: a setting or the environment. */
  fix: string
  /** Where to read about the rule. */
  docs: string
  line: number | null
  package: string
  version: string
  /** The versions that fix it, as its advisory lists them. */
  fixedIn: string[]
  /** Its other ids: the CVE, the GitHub advisory. */
  aliases: string[]
  fixedAt: string | null
  rule: string
  /** The ticket written to fix it, if one was. */
  ticket: FixTicket | null
  /** Why it was muted, when it is and whoever muted it said. */
  mutedNote: string
}
