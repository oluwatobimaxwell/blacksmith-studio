import { BuiltInAppEnum } from '@blacksmith/api'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import type { AppManifest } from '../types'

export const ARTIFACTS_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_ARTIFACTS,
  group: {
    label: ARTIFACT_WORDS.Docs,
    hint: 'The plans, specs and files the work goes by',
    section: 'Work',
    icon: 'artifacts',
    takes: ['artifact-type'],
  },
  shows: { in: ['chat', 'session'] },
  adds: { tab: { builtIn: { page: 'artifacts', repeats: { own: ['artifacts', 'artifact'], identity: 'artifact' } } } },
}
