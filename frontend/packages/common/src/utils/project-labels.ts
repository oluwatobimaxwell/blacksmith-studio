import { ArchetypeEnum, ModeEnum, SpecializationEnum } from '@blacksmith/api'

/** Typed on the enum, so an archetype added on the backend fails the build
 *  here rather than rendering its slug at someone. */
export const ARCHETYPE_LABEL: Record<ArchetypeEnum, string> = {
  [ArchetypeEnum.STARTUP_SENIOR]: 'Startup Senior',
  [ArchetypeEnum.BIG_TECH_SENIOR]: 'Big-Tech Senior',
  [ArchetypeEnum.CRAFT_SENIOR]: 'Craft Senior',
}

export const MODE_LABEL: Record<string, string> = {
  [ModeEnum.APPRENTICESHIP]: 'Apprenticeship',
  [ModeEnum.PROFESSIONAL]: 'Professional',
}

export const SPECIALIZATION_LABEL: Record<string, string> = {
  [SpecializationEnum.FRONTEND]: 'Frontend',
  [SpecializationEnum.BACKEND]: 'Backend',
  [SpecializationEnum.FULLSTACK]: 'Full-stack',
  [SpecializationEnum.DATABASE]: 'Database',
  [SpecializationEnum.ML]: 'ML',
  [SpecializationEnum.INFRASTRUCTURE]: 'Infrastructure',
  [SpecializationEnum.MOBILE]: 'Mobile',
}

/** Format an archetype value (raw or empty) into its display label.
 *  Returns null when the value is missing or unknown so callers can
 *  conditionally render. */
export function getArchetypeLabel(value: string | null | undefined): string | null {
  if (!value) return null
  return ARCHETYPE_LABEL[value as ArchetypeEnum] ?? null
}

export function getSpecializationLabel(value: string | null | undefined): string | null {
  if (!value) return null
  return SPECIALIZATION_LABEL[value] ?? null
}
