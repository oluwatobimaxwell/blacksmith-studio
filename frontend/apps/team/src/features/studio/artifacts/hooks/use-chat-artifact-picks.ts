import { useMemo } from 'react'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { useChatArtifactList } from './use-chat-artifact-list'
import { useOpenArtifactsTab } from './use-open-artifacts-tab'

/** One of a chat's own artifacts as a pick: what it is called, its type, and opening it in a tab of its own. */
export interface ArtifactPick {
  key: string
  title: string
  format: string
  onOpen: () => void
}

/** The `most` of a chat's own artifacts still there, each opened in a tab of its own; none for a ticket's. */
export function useChatArtifactPicks(subject: StudioSubject, most: number): ArtifactPick[] {
  const { written, handed } = useChatArtifactList(subject)
  const open = useOpenArtifactsTab(subject)
  return useMemo(() => {
    if (!open) return []
    return [...written, ...handed]
      .flatMap(({ key, doc, artifact }) =>
        key
          ? [{ key, title: doc.title, format: artifact?.format ?? doc.format ?? 'doc', onOpen: () => open(key) }]
          : [],
      )
      .slice(0, most)
  }, [written, handed, open, most])
}
