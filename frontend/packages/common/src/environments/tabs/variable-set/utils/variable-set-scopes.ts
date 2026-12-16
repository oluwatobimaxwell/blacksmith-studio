import type { VariableScopes } from '../../../../variables/utils/variable-scope'

export type VariableSetScope = 'own' | 'shared' | 'target'

/** Where a variable added to the shared set goes: every environment. */
export const SHARED_SCOPES: VariableScopes<VariableSetScope> = [
  {
    value: 'shared',
    label: 'Every environment',
    hint: 'Every environment of this project reads it, unless the environment sets its own.',
    keyPlaceholder: 'SENTRY_DSN',
    canBeSecret: true,
  },
]

/** Where a variable added to one environment goes: that environment alone. */
export function ownScopes(name: string): VariableScopes<VariableSetScope> {
  return [
    {
      value: 'own',
      label: `${name} only`,
      hint: `Only ${name} reads it. Where a shared variable has the same name, this one wins in ${name}.`,
      keyPlaceholder: 'DATABASE_URL',
      canBeSecret: true,
    },
  ]
}
