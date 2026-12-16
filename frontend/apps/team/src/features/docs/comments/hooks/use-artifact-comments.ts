import { useCallback, useMemo, useState } from 'react'
import { StatusE46Enum, type ArtifactThread, type ProjectDocument } from '@blacksmith/api'
import {
  useArtifactThreads,
  useDecideArtifactSuggestion,
  useReplyToArtifactThread,
  useResolveArtifactThread,
} from '@blacksmith/common/queries/artifact-comments'
import { useDisclosure, useToast, type CommentsFilter } from '@blacksmith/ui-kit'
import { THE_AGENT } from '@/shared/utils/the-agent'
import type { ArtifactCommentType } from '../utils/artifact-comment-type'
import { threadViews } from '../utils/thread-views'

/** An artifact's comment threads, for any type: their cards, the one chosen, the Comments panel and its filter, and
 *  replying, resolving, and accepting or rejecting a suggested change. Accepting puts the change into the artifact
 *  first, through its type; the artifact then saves itself, and the suggestion is recorded and its thread resolved. */
export function useArtifactComments(doc: ProjectDocument, type: ArtifactCommentType) {
  const threads = useArtifactThreads(doc.id, doc.project)
  const reply = useReplyToArtifactThread(doc.id)
  const resolve = useResolveArtifactThread(doc.id)
  const decide = useDecideArtifactSuggestion(doc.id)
  const toast = useToast()
  const [activeId, setActiveId] = useState<string | null>(null)
  const panel = useDisclosure()
  const [filter, setFilter] = useState<CommentsFilter>('open')

  const raw = useMemo(() => threads.data ?? [], [threads.data])
  const decideOn = decide.mutate
  const onDecide = useCallback(
    (thread: ArtifactThread, suggestionId: string, change: unknown, accepted: boolean) => {
      if (accepted && !type.applyChange?.(change, thread.quote)) {
        toast({ intent: 'warning', title: 'The text this change is for has moved or gone.' })
        return
      }
      decideOn({ path: { document_id: doc.id, id: thread.id, suggestion_id: suggestionId }, body: { accepted } })
    },
    [type, toast, decideOn, doc.id],
  )
  const views = useMemo(() => threadViews(raw, { type, agentName: THE_AGENT.name, onDecide }), [raw, type, onDecide])

  return {
    raw,
    views,
    openCount: raw.filter((thread) => thread.status === StatusE46Enum.OPEN).length,
    activeId,
    select: setActiveId,
    /** A thread chosen in the Comments panel: picked, and brought into view where its type does that. */
    choose: (id: string | null) => {
      setActiveId(id)
      const thread = id ? raw.find((item) => item.id === id) : undefined
      if (thread) type.reveal?.(thread)
    },
    howToComment: type.howToComment,
    panel: {
      isOpen: panel.isOpen,
      open: panel.onOpen,
      toggle: panel.onToggle,
      close: panel.onClose,
      filter,
      setFilter,
    },
    reply: (id: string, body: string) => reply.mutate({ path: { document_id: doc.id, id }, body: { body } }),
    resolve: (id: string, resolved: boolean) =>
      resolve.mutate({
        path: { document_id: doc.id, id },
        body: { status: resolved ? StatusE46Enum.RESOLVED : StatusE46Enum.OPEN },
      }),
  }
}

export type ArtifactCommentsState = ReturnType<typeof useArtifactComments>
