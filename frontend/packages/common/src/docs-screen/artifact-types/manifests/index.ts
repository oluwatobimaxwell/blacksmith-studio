import type { ArtifactTypeApp } from '../types'
import { DATA_APP } from './data'
import { DESIGN_APP } from './design'
import { DESIGN_SYSTEM_APP } from './design-system'
import { DOC_APP } from './doc'
import { PAGE_APP } from './page'
import { SHEET_APP } from './sheet'
import { SLIDES_APP } from './slides'
import { WHITEBOARD_APP } from './whiteboard'

/** The artifact types that ship with Studio, each an app in the Artifacts group, in the order lists show them. */
export const ARTIFACT_TYPE_APPS: readonly ArtifactTypeApp[] = [
  DOC_APP,
  PAGE_APP,
  SHEET_APP,
  SLIDES_APP,
  WHITEBOARD_APP,
  DATA_APP,
  DESIGN_APP,
  DESIGN_SYSTEM_APP,
]
