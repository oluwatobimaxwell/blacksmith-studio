import { useMemo } from 'react'
import { useDocLibrary } from '@blacksmith/common/queries/project-docs'
import { subjectProjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import { docKey } from '../utils/artifact-key'
import { recentlyRead } from '../utils/recently-read'
import { useChatArtifactPicks, type ArtifactPick } from './use-chat-artifact-picks'
import { useOpenArtifactsTab } from './use-open-artifacts-tab'

/** The `most` artifacts worth going back to beside a chat: its own first, then the project's the person opened last,
 *  each once and opened in a tab of its own; none for a ticket's chat. */
export function useRecentArtifactPicks(subject: StudioSubject, most: number): ArtifactPick[] {
  const own = useChatArtifactPicks(subject, most)
  const open = useOpenArtifactsTab(subject)
  const library = useDocLibrary(open ? subjectProjectId(subject) : undefined)
  return useMemo(() => {
    if (!open) return []
    const read = recentlyRead(library.data?.documents ?? [], most).map((doc) => ({
      key: docKey(doc.id),
      title: doc.title,
      format: doc.format ?? 'doc',
      onOpen: () => open(docKey(doc.id)),
    }))
    const seen = new Set(own.map((pick) => pick.key))
    return [...own, ...read.filter((pick) => !seen.has(pick.key))].slice(0, most)
  }, [own, open, library.data, most])
}
