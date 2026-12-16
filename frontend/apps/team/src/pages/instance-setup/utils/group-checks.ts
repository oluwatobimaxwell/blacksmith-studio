import type { CheckResult } from '@blacksmith/api'

export interface CheckGroup {
  label: string
  /** Required when any of its checks is: setup cannot go on while one fails. */
  isRequired: boolean
  checks: CheckResult[]
}

/** The checks under their group's name, groups in the order they first appear. */
export function groupChecks(checks: CheckResult[]): CheckGroup[] {
  const groups = new Map<string, CheckResult[]>()
  for (const check of checks) groups.set(check.group_label, [...(groups.get(check.group_label) ?? []), check])
  return [...groups].map(([label, grouped]) => ({
    label,
    isRequired: grouped.some((check) => check.kind === 'required'),
    checks: grouped,
  }))
}

/** A group's result: its worst check's. */
export function groupStatus(group: CheckGroup): 'passed' | 'warning' | 'failed' {
  if (group.checks.some((check) => check.status === 'failed')) return 'failed'
  if (group.checks.some((check) => check.status === 'warning')) return 'warning'
  return 'passed'
}
