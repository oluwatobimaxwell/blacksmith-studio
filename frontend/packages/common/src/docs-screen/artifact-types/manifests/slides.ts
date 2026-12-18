import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const SLIDES_APP: ArtifactTypeApp = {
  id: 'studio.slides',
  group: 'studio.artifacts',
  adds: {
    artifactType: {
      key: DocumentFormatEnum.SLIDES,
      label: 'Slides',
      plural: 'Slides',
      icon: 'presentation',
      color: 'warning',
    },
  },
}
