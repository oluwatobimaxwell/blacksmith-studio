import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const SHEET_APP: ArtifactTypeApp = {
  id: 'studio.sheet',
  group: 'studio.artifacts',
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
