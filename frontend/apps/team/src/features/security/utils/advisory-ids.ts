import type { SecurityFinding } from './security-finding'

/** The ids an advisory is known by, its own first, as many as are worth showing. */
export function advisoryIds(finding: Pick<SecurityFinding, 'rule' | 'aliases'>): string[] {
  return [finding.rule, ...finding.aliases.filter((alias) => alias !== finding.rule)].slice(0, 4)
}
