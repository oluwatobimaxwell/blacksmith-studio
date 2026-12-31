import { useMemo } from 'react'
import { useDocUploads, useProjectDocsPage } from '@blacksmith/common/docs-screen'
import { docsSidebarGroups, docsSidebarViews } from '@/features/docs/utils'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStudioField } from '@/stores'
import { subjectId, subjectTarget, type StudioSubject } from '../../screen/utils/studio-subject'
import { docKey, readArtifactKey } from '../utils/artifact-key'
import { handedArtifacts } from '../utils/handed-artifacts'
import { handedOnly } from '../utils/written-artifacts'
import { useArtifactHref } from './use-artifact-href'
import { useArtifactsTab } from './use-artifacts-tab'
import { useChatArtifacts } from './use-chat-artifacts'
import { useWrittenArtifacts } from './use-written-artifacts'

/** A chat's Artifacts tab: the project's artifacts, every one or the unread ones, grouped, or this chat's, written in it or handed to it; one open to read; and a new one, written or uploaded. */
export function useStudioArtifacts(projectId: string, target: StudioSubject) {
  const chatId = subjectId(target)
  const { tab, setTab } = useArtifactsTab(chatId)
  const [openKey, open] = useStudioField(chatId, 'artifact')
  const p = useBuildPath()
  const list = useProjectDocsPage({ projectId, onlyUnread: tab === 'unread' })
  const chatDocs = useChatArtifacts(subjectTarget(target))
  const uploads = useDocUploads(projectId)
  const docsHref = p.build(Path.ProjectDocs)
  const hrefOf = useArtifactHref()
  const all = useMemo(() => [...list.docs, ...list.upcoming], [list.docs, list.upcoming])
  const groups = useMemo(
    () =>
      docsSidebarGroups(
        tab === 'unread' ? list.docs : all,
        (doc) => () => open(docKey(doc.id)),
        (doc) => docKey(doc.id) === openKey,
      ),
    [tab, list.docs, all, open, openKey],
  )
  const views = useMemo(
    () => docsSidebarViews(list.unreadCount, tab === 'chat' ? null : tab, (view) => () => setTab(view)),
    [list.unreadCount, tab, setTab],
  )
  const listed = useMemo(() => new Map(all.map((doc) => [docKey(doc.id), doc])), [all])
  const written = useWrittenArtifacts(target, hrefOf)
  const handed = useMemo(() => handedOnly(handedArtifacts(chatDocs, listed), written), [chatDocs, listed, written])
  const opened = readArtifactKey(openKey)
  return {
    projectId,
    tab,
    setTab,
    /** Every artifact, or the unread ones, each shown in place; none is marked while this chat's are shown. */
    views,
    groups,
    /** This chat's: those its teammate wrote or changed, and those handed to it apart from these. */
    written,
    handed,
    isLoading: list.isLoading,
    /** The project has no artifact yet. */
    isEmpty: list.isEmpty && list.upcoming.length === 0,
    /** The artifact open, by key, and what it is; null for none. */
    openKey,
    opened,
    open,
    close: () => open(''),
    /** Keeps files as artifacts of their own. */
    uploads,
    docsHref,
    hrefOf,
  }
}

export type StudioArtifacts = ReturnType<typeof useStudioArtifacts>
