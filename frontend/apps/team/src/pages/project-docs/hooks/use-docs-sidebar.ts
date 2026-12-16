import { useCallback, useMemo } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useLocation } from 'react-router-dom'
import { useProjectDocsPage } from '@blacksmith/common/docs-screen'
import { docsSidebarGroups, docsSidebarViews } from '@/features/docs'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { DOCS_SHOW_PARAM } from '../utils'
import { useDocsListPage } from './use-docs-list-page'

/** The Artifacts page's own list: the views over every artifact, then every one, grouped; the open one marked. None while the project has neither, when the page's empty state starts the first. */
export function useDocsSidebar() {
  const { projectId } = useCurrentProject()
  const p = useBuildPath()
  const { pathname } = useLocation()
  const { onlyUnread } = useDocsListPage()
  const { docs, upcoming, unreadCount, isEmpty } = useProjectDocsPage({ projectId })
  const docsHref = p.build(Path.ProjectDocs)
  const hrefOf = useCallback((doc: ProjectDocument) => p.build(Path.ProjectDocDetail, { docId: doc.id }), [p])
  const groups = useMemo(
    () => docsSidebarGroups([...docs, ...upcoming], hrefOf, (_, to) => pathname === to),
    [docs, upcoming, hrefOf, pathname],
  )
  const onList = pathname === docsHref
  return {
    views: docsSidebarViews(unreadCount, onList ? (onlyUnread ? 'unread' : 'all') : null, (view) =>
      view === 'all' ? docsHref : `${docsHref}?${DOCS_SHOW_PARAM.key}=${DOCS_SHOW_PARAM.unread}`,
    ),
    groups,
    /** An artifact's own page. */
    hrefOf,
    isEmpty: isEmpty && upcoming.length === 0,
  }
}
