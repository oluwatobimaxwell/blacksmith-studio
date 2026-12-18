import { BuiltInAppEnum, DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactTypeApp } from '../types'

export const PAGE_APP: ArtifactTypeApp = {
  id: BuiltInAppEnum.STUDIO_PAGE,
  group: BuiltInAppEnum.STUDIO_ARTIFACTS,
  adds: {
    artifactType: {
      key: DocumentFormatEnum.PAGE,
      label: 'Page',
      plural: 'Pages',
      icon: 'app-window',
      color: 'purple.400',
      make: { hint: 'Build a web page' },
    },
  },
}
