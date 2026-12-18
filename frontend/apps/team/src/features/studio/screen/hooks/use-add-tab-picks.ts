import { useCreateArtifact } from '@/features/docs/hooks'
import { CREATABLE_ARTIFACT_TYPES } from '@blacksmith/common/docs-screen'
import { useStableCallback } from '@/shared/hooks'
import { useRecentArtifactPicks } from '../../artifacts/hooks/use-recent-artifact-picks'
import { useOpenArtifactsTab } from '../../artifacts/hooks/use-open-artifacts-tab'
import { docKey } from '../../artifacts/utils/artifact-key'
import { useCodeChatPicks } from '../../chat-work/hooks/use-code-chat-picks'
import { useRecentSprintPicks } from '../../tickets/hooks/use-recent-sprint-picks'
import { subjectProjectId, type StudioSubject } from '../utils/studio-subject'

/** The most recent artifacts, code chats and sprints the launcher and "+" menu list. */
const MOST_ARTIFACTS = 4
const MOST_CODE_CHATS = 3
const MOST_SPRINTS = 3

/** What the "+" menu offers beside the pages, for a chat: a new artifact of each type, made at once and opened
 *  in a tab, the type being made while it is, then `onDone`; the artifacts worth going back to; a plain chat's
 *  code chats; and the project's recent sprints. Each opens in a tab of its own; none for a ticket's chat. */
export function useAddTabPicks(subject: StudioSubject, onDone: () => void) {
  const open = useOpenArtifactsTab(subject)
  const projectId = subjectProjectId(subject) || undefined
  const made = useStableCallback((docId: string) => {
    open?.(docKey(docId))
    onDone()
  })
  const make = useCreateArtifact(projectId, made)
  return {
    kinds: open ? CREATABLE_ARTIFACT_TYPES.map((format) => ({ format, onMake: () => make.create(format) })) : [],
    creating: make.creating,
    artifacts: useRecentArtifactPicks(subject, MOST_ARTIFACTS),
    codeChats: useCodeChatPicks(projectId ?? '', subject.kind === 'chat' ? subject.chatId : null).slice(
      0,
      MOST_CODE_CHATS,
    ),
    sprints: useRecentSprintPicks(subject, MOST_SPRINTS),
  }
}

export type AddTabPicks = ReturnType<typeof useAddTabPicks>
