import type { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactIcon } from './artifact-icon'

/** An app that adds one artifact type, joining the Artifacts group (docs/apps-framework.md). Studio stores the
 *  content; the type says how one shows at a glance and whether one can be made yet. */
export interface ArtifactTypeApp {
  /** Publisher and name, dotted: `studio.doc`. */
  id: string
  /** The group it joins, by the id of the app that started it. */
  group: string
  adds: {
    artifactType: {
      /** The format artifacts of this type are stored as. */
      key: DocumentFormatEnum
      label: string
      /** What a list of them is headed. */
      plural: string
      icon: ArtifactIcon
      /** The colour its tile is tinted. */
      color: string
      /** Offered in the New menus, with what one is for in a few words. */
      make?: { hint: string }
    }
  }
}
