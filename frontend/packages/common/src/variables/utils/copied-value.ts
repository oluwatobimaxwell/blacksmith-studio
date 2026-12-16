import type { ResolvedVariable } from '@blacksmith/api'

/** What copying a value takes: what its deploy writes, when that is known and may be shown; else the value as written. */
export function copiedValue(value: string, resolved: ResolvedVariable | null | undefined): string {
  return resolved && !resolved.problem && !resolved.is_hidden ? resolved.value : value
}
