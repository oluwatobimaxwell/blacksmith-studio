import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const DOC_APP: ArtifactTypeApp = {
  id: 'studio.doc',
  group: 'studio.artifacts',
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
