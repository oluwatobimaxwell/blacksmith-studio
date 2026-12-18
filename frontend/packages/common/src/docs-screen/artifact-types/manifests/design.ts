import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DESIGN_APP: ArtifactTypeApp = {
  id: 'studio.design',
  group: 'studio.artifacts',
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
