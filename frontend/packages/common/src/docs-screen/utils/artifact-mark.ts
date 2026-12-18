import type { LucideIcon } from 'lucide-react'
import type { DocumentFormatEnum } from '@blacksmith/api'
import { ARTIFACT_TYPE_APPS } from '../artifact-types/manifests'
import { artifactIcon } from '../artifact-types/utils/artifact-icon'

/** How an artifact of a type shows at a glance: its glyph, the colour its tile is tinted, what one is called, what a
 *  list of them is headed, and, for a type the New menus offer, what one is for. */
export interface ArtifactMark {
  icon: LucideIcon
  color: string
  label: string
  plural: string
  hint?: string
}

const TYPES = ARTIFACT_TYPE_APPS.map((app) => app.adds.artifactType)

const MARKS: Record<string, ArtifactMark> = Object.fromEntries(
  TYPES.map(({ key, icon, color, label, plural, make }) => [
    key,
    { icon: artifactIcon(icon), color, label, plural, hint: make?.hint },
  ]),
)

/** Every artifact type, in the order lists show them. */
export const ARTIFACT_TYPES: readonly DocumentFormatEnum[] = TYPES.map((type) => type.key)

/** The types a new artifact can be made as from a New menu, in the order they are offered. */
export const CREATABLE_ARTIFACT_TYPES: readonly DocumentFormatEnum[] = TYPES.flatMap((type) =>
  type.make ? [type.key] : [],
)

/** The mark of an artifact's type (`format`); a doc's for one not known yet. */
export function artifactMark(format?: string): ArtifactMark {
  return MARKS[format ?? 'doc'] ?? MARKS.doc!
}
