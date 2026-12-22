import type { FilterOption } from '@blacksmith/common/filter-menu'
import { ARTIFACT_TYPES, artifactMark } from '@blacksmith/common/docs-screen'

/** The types the artifacts list can be narrowed to, after the choice that shows them all. */
export const ARTIFACT_TYPE_OPTIONS: FilterOption[] = [
  { value: '', label: 'Any type' },
  ...ARTIFACT_TYPES.map((type) => ({ value: type, label: artifactMark(type).plural })),
]
