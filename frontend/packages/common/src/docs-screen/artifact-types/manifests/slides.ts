import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const SLIDES_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_SLIDES,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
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
