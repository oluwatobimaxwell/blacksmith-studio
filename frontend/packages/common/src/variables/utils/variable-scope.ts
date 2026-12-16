/** Where a variable being added goes, as its form offers it. */
export interface VariableScope<S extends string> {
  value: S
  label: string
  /** Under the choice: what it means. */
  hint: string
  keyPlaceholder: string
  canBeSecret: boolean
}

/** The choices a form offers, the first chosen to begin with. */
export type VariableScopes<S extends string> = readonly [VariableScope<S>, ...VariableScope<S>[]]
