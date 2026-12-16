import { Boxes, FlaskConical, GitBranch, Rocket, type LucideIcon } from 'lucide-react'
import type { EnvironmentKindEnum } from '@blacksmith/api'

/** The icon each type of environment is marked with. */
export const KIND_ICONS: Record<EnvironmentKindEnum, LucideIcon> = {
  production: Rocket,
  staging: FlaskConical,
  feature: GitBranch,
  other: Boxes,
}

/** The tint of each type's mark: production stands out, the rest stay quiet. */
export const KIND_TINTS: Record<EnvironmentKindEnum, { bg: string; color: string }> = {
  production: { bg: 'brand.soft', color: 'brand.text' },
  staging: { bg: 'surface.subtle', color: 'ink.muted' },
  feature: { bg: 'surface.subtle', color: 'ink.muted' },
  other: { bg: 'surface.subtle', color: 'ink.muted' },
}
