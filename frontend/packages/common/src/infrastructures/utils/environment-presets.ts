import type { LucideIcon } from 'lucide-react'
import type { EnvironmentKindEnum } from '@blacksmith/api'
import type { SelectFieldOption } from '@blacksmith/ui-kit'
import { KIND_ICONS } from './environment-kinds'

/** A type an environment can have: what it is called, what it is for, and its icon. */
export interface EnvironmentType {
  kind: EnvironmentKindEnum
  label: string
  description: string
  icon: LucideIcon
}

/** Each type an environment can have. */
export const ENVIRONMENT_TYPES: readonly EnvironmentType[] = [
  {
    kind: 'production',
    label: 'Production',
    description: 'What your users use. Deploys here go out to everyone.',
    icon: KIND_ICONS.production,
  },
  {
    kind: 'staging',
    label: 'Staging',
    description: 'A copy of production to try changes on before they go out.',
    icon: KIND_ICONS.staging,
  },
  {
    kind: 'feature',
    label: 'Feature',
    description: 'Where each branch is deployed on its own, to review it before it is merged.',
    icon: KIND_ICONS.feature,
  },
  {
    kind: 'other',
    label: 'Other',
    description: 'Anything else, such as a demo or a place for QA. Nothing deploys to it by itself.',
    icon: KIND_ICONS.other,
  },
]

/** Each type as a choice in a dropdown. */
export const ENVIRONMENT_TYPE_OPTIONS: SelectFieldOption[] = ENVIRONMENT_TYPES.map((type) => ({
  value: type.kind,
  label: type.label,
}))

/** A ready-made environment to start from: a type with its own name. */
export interface EnvironmentPreset extends EnvironmentType {
  name: string
}

/** The ready-made environments: one of each type that deploys, named after it. */
export const ENVIRONMENT_PRESETS: readonly EnvironmentPreset[] = ENVIRONMENT_TYPES.filter(
  (type) => type.kind !== 'other',
).map((type) => ({
  ...type,
  name: type.label,
}))
