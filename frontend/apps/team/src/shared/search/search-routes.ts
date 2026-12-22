import type { SearchRoutes } from '@blacksmith/common/search'
import { buildPath, type Path } from '@/router/paths'
import { GOTO_SPECS, NEW_SPECS } from './commands/catalogue'
import { hitHref } from './utils/hit-href'

export const SEARCH_ROUTES: SearchRoutes = {
  goto: GOTO_SPECS,
  create: NEW_SPECS,
  buildPath(path: Path, params) {
    return buildPath(path, params)
  },
  hitHref,
  familyLabels: { knowledge: 'Artifacts' },
}
