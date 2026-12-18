import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DATA_APP: ArtifactTypeApp = {
  id: 'studio.data',
  group: 'studio.artifacts',
  adds: {
    artifactType: {
      key: DocumentFormatEnum.DATA,
      label: 'Data',
      plural: 'Data',
      icon: 'bar-chart',
      color: 'cyan.400',
    },
  },
}
