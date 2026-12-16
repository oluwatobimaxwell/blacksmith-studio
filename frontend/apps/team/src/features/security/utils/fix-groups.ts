import pluralize from 'pluralize'
import { FINDING_KINDS } from './finding-kinds'
import type { FixTicket } from '@blacksmith/api'
import type { SecurityFinding } from './security-finding'
import { severityRank, worseOf } from './severity-look'
import { compareVersions, nextFixedVersion } from './version-order'

/** What one fix clears: every finding in one package of one lockfile, which a single upgrade fixes, or one secret,
 *  setting or problem in an environment. */
export interface FixGroup {
  key: string
  kind: SecurityFinding['kind']
  /** The package, what kind of secret, or what is wrong. */
  title: string
  /** What to do, in a line: `Upgrade 1.1.16 → 1.1.20`, `Revoke it, then take it out of the history`, or the
   *  setting to change. */
  action: string
  /** The package's version in use; empty for a secret. */
  version: string
  /** The lockfile, the file and line, or the environment and service. */
  where: string
  /** The version that clears every issue the advisories have a fix for; null for a secret, or with no fix released. */
  target: string | null
  /** The worst of its findings. */
  severity: SecurityFinding['severity']
  findings: SecurityFinding[]
  /** The ticket written to fix it, if one was. */
  ticket: FixTicket | null
  /** Why it was muted, if it is and someone said; empty otherwise. */
  mutedNote: string
}

/** The findings as the fixes that clear them, worst first, then the ones clearing the most. */
export function fixGroups(findings: readonly SecurityFinding[]): FixGroup[] {
  const groups = new Map<string, SecurityFinding[]>()
  findings.forEach((finding) => {
    const key = finding.kind === 'dependency' ? `${finding.path}|${finding.package}` : finding.id
    groups.set(key, [...(groups.get(key) ?? []), finding])
  })
  return [...groups]
    .map(([key, members]) => groupOf(key, members))
    .sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || b.findings.length - a.findings.length)
}

function groupOf(key: string, findings: SecurityFinding[]): FixGroup {
  const first = findings[0]!
  const ticket = findings.find((finding) => finding.ticket)?.ticket ?? null
  const mutedNote = findings.find((finding) => finding.mutedNote)?.mutedNote ?? ''
  const severity = findings.reduce<SecurityFinding['severity'] | null>(
    (worst, finding) => worseOf(worst, finding.severity),
    null,
  )!
  if (first.kind !== 'dependency') {
    const isSecret = first.kind === 'secret'
    return {
      key,
      kind: first.kind,
      title: isSecret ? secretTitle(first.rule) : first.title,
      action: isSecret ? 'Revoke it, then take it out of the history' : first.fix || FINDING_KINDS[first.kind].change,
      where: whereOf(first),
      version: '',
      target: null,
      severity,
      findings,
      ticket,
      mutedNote,
    }
  }
  const targets = findings.map((finding) => nextFixedVersion(first.version, finding.fixedIn))
  const known = targets.filter((target): target is string => target !== null).sort(compareVersions)
  const target = known[known.length - 1] ?? null
  return {
    key,
    kind: first.kind,
    title: first.package,
    action: upgradeAction(first.version, target, known.length, targets.length),
    where: first.path,
    version: first.version,
    target,
    severity,
    findings,
    ticket,
    mutedNote,
  }
}

/** Where a finding is: its environment and service, or its file and line. */
function whereOf(finding: SecurityFinding): string {
  if (finding.environment) return [finding.environment, finding.service].filter(Boolean).join(' · ')
  return finding.line ? `${finding.path}:${finding.line}` : finding.path
}

/** The upgrade that clears every advisory: the highest of each one's next fixed version. */
function upgradeAction(current: string, target: string | null, fixable: number, total: number): string {
  if (!target) return `${current} has no fixed release yet`
  const partial = fixable < total ? `, which clears ${pluralize('issue', fixable, true)}` : ''
  return `Upgrade ${current} → ${target}${partial}`
}

/** `generic-api-key` reads "Generic API key committed". */
function secretTitle(rule: string): string {
  const words = rule
    .replace(/-/g, ' ')
    .replace(/\bapi\b/gi, 'API')
    .replace(/\baws\b/gi, 'AWS')
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} committed`
}
