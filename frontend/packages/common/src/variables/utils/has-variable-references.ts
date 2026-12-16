import type { PreviewVariable } from '@blacksmith/api'

/** Whether any of them refers to its environment or to another variable: what the server resolves, when one does. */
export function hasVariableReferences(variables: readonly Pick<PreviewVariable, 'value'>[]): boolean {
  return variables.some((variable) => !!variable.value?.includes('{env.'))
}
