import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DOC_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_DOC,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
  adds: {
    artifactType: {
      key: DocumentFormatEnum.DOC,
      label: 'Doc',
      plural: 'Docs',
      icon: 'file-text',
      color: 'blue.400',
      make: { hint: 'Write and share' },
    },
  },
}
