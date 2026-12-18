import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DESIGN_SYSTEM_APP: ArtifactTypeApp = {
  id: 'studio.design-system',
  group: 'studio.artifacts',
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
