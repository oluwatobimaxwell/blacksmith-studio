import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const SHEET_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_SHEET,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
  adds: {
    artifactType: {
      key: DocumentFormatEnum.SHEET,
      label: 'Sheet',
      plural: 'Sheets',
      icon: 'sheet',
      color: 'success',
    },
  },
}
