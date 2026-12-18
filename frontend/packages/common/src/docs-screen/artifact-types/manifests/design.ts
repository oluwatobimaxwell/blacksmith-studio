import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DESIGN_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_DESIGN,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
  adds: {
    artifactType: {
      key: DocumentFormatEnum.DESIGN,
      label: 'Design',
      plural: 'Designs',
      icon: 'palette',
      color: 'orange.400',
    },
  },
}
