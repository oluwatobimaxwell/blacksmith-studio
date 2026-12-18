import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DESIGN_SYSTEM_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_DESIGN_SYSTEM,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
  adds: {
    artifactType: {
      key: DocumentFormatEnum.DESIGN_SYSTEM,
      label: 'Design system',
      plural: 'Design systems',
      icon: 'component',
      color: 'teal.400',
    },
  },
}
