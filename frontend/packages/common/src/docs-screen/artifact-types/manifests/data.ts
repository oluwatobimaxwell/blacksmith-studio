import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DATA_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_DATA,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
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
