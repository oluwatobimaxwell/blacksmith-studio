import type { PreviewVariable, ResolvedVariable } from '@blacksmith/api'

export interface VariableSetRow {
  variable: PreviewVariable
  /** Beside its name, when one of the other set has the same name: which of the two the environment gets. */
  note?: string
  /** A shared one the environment overrides: shown, but not what it gets. */
  isOverridden: boolean
  /** What it resolves to, for one with references that the environment gets. */
  resolved?: ResolvedVariable
}

/** A set's variables matching the search: the set's own, to change here, and for an environment the shared ones it
 *  reads too, shown only; each the environment gets with what it resolves to. `name` is the environment's. */
export function variableSetRows(
  shared: PreviewVariable[],
  own: PreviewVariable[],
  isShared: boolean,
  name: string,
  search: string,
  resolved: readonly ResolvedVariable[] = [],
) {
  const wanted = search.trim().toLowerCase()
  const resolvedOf = new Map(resolved.map((each) => [each.key, each]))
  const matches = (variable: PreviewVariable) => variable.key.toLowerCase().includes(wanted)
  if (isShared) {
    return {
      own: shared.filter(matches).map((variable): VariableSetRow => ({ variable, isOverridden: false })),
      inherited: [] as VariableSetRow[],
    }
  }
  const ownKeys = new Set(own.map((variable) => variable.key))
  const sharedKeys = new Set(shared.map((variable) => variable.key))
  return {
    own: own.filter(matches).map((variable): VariableSetRow => ({
      variable,
      note: sharedKeys.has(variable.key) ? 'overrides the shared one' : undefined,
      isOverridden: false,
      resolved: resolvedOf.get(variable.key),
    })),
    inherited: shared.filter(matches).map((variable): VariableSetRow => ({
      variable,
      note: ownKeys.has(variable.key) ? `${name}'s own wins` : undefined,
      isOverridden: ownKeys.has(variable.key),
      resolved: ownKeys.has(variable.key) ? undefined : resolvedOf.get(variable.key),
    })),
  }
}
