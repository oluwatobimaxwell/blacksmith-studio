import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const WHITEBOARD_APP: ArtifactTypeApp = {
  id: 'studio.whiteboard',
  group: 'studio.artifacts',
  adds: {
    artifactType: {
      key: DocumentFormatEnum.WHITEBOARD,
      label: 'Whiteboard',
      plural: 'Whiteboards',
      icon: 'shapes',
      color: 'pink.400',
      make: { hint: 'Sketch and diagram' },
    },
  },
}
