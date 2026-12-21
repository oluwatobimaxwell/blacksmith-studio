import { useMemo } from 'react'
import { Files, MailOpen } from 'lucide-react'
import type { RouteTab } from '@blacksmith/common/route-tabs'
import { ARTIFACT_WORDS, useProjectDocsPage } from '@blacksmith/common/docs-screen'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { DOCS_SHOW_PARAM } from '../utils'
import { useDocsListPage } from './use-docs-list-page'

/** The Artifacts page's views as tabs: every artifact, or the unread ones with how many there are; the shown one
 *  picked. */
export function useArtifactTabs(): { tabs: RouteTab[]; active: string } {
  const { projectId } = useCurrentProject()
  const p = useBuildPath()
  const { onlyUnread } = useDocsListPage()
  const { unreadCount } = useProjectDocsPage({ projectId })
  return useMemo(() => {
    const all = p.build(Path.ProjectDocs)
    const unread = `${all}?${DOCS_SHOW_PARAM.key}=${DOCS_SHOW_PARAM.unread}`
    return {
      tabs: [
        { label: `All ${ARTIFACT_WORDS.docs}`, icon: Files, href: all },
        { label: unreadCount ? `Unread ${unreadCount}` : 'Unread', icon: MailOpen, href: unread },
      ],
      active: onlyUnread ? unread : all,
    }
  }, [p, unreadCount, onlyUnread])
}
