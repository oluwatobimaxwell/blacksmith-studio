import type { ReferenceCatalog } from '../utils/reference-catalog'
import { referenceProblem } from '../utils/reference-syntax'
import { REFERENCE_HINT } from '../utils/reference-triggers'
import { referenceWarnings } from '../utils/reference-warnings'

/** What a variable's value field says of the references written in it: what is wrong, as the server says on save;
 *  and, where references resolve and there is room under it, how to pick one and those the environment does not have
 *  now. */
export function useVariableValueField(
  value: string,
  references: ReferenceCatalog | undefined,
  ownKey: string,
  isCompact = false,
) {
  const own = `{env.variables.${ownKey}}`
  return {
    /** Every reference but its own name: a variable never refers to itself. */
    items: references?.options.filter((option) => option.value !== own) ?? [],
    problem: referenceProblem(value, ownKey),
    notes: references && !isCompact ? [REFERENCE_HINT, ...referenceWarnings(value, references)] : [],
  }
}
