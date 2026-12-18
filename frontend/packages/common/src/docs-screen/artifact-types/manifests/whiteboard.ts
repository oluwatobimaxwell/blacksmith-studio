import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const WHITEBOARD_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_WHITEBOARD,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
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
