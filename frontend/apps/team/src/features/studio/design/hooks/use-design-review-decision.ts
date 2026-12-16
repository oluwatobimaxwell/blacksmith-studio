import { useState } from 'react'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useDirectUpload } from '@/shared/hooks'
import {
  chatOwnerId,
  useChatDesignReview,
  useGiveDesignReview,
  usePostChatMessage,
  type ChatTarget,
} from '@/api/hooks/chat'
import { designNotesMessage } from '../../composer/utils/design-notes-message'
import { openNotes } from '../utils/design-note-states'
import { sendBackCopy } from '../utils/send-back'
import { useFailureToast } from '@blacksmith/common/hooks'

/**
 * Giving the design review: approve it, once confirmed, or send it back for changes from a drawer. The design notes still
 * open go with it and say what to change, so a summary is only needed when none do; screenshots may be added. It goes
 * to the teammate in the chat too, unless the reviewer says not, so the fix starts at once.
 */
export function useDesignReviewDecision(target: ChatTarget) {
  const toast = useToast()
  const give = useGiveDesignReview(target)
  const post = usePostChatMessage(target)
  const drawer = useDisclosure()
  const confirmApprove = useDisclosure()
  const [note, setNote] = useState('')
  const [tellTeammate, setTellTeammate] = useState(true)
  const [passNotes, setPassNotes] = useState(true)
  const { state } = useChatDesignReview(target)
  const open = openNotes(state?.notes ?? [])
  const images = useDirectUpload({ purpose: 'design_review', ownerId: chatOwnerId(target) })
  const failed = useFailureToast()('Could not save the design review')
  const carried = tellTeammate && passNotes ? open : []
  const copy = sendBackCopy(carried.length)
  const waitingOn = images.isUploading
    ? 'Waiting for the files to finish uploading.'
    : images.hasFailed
      ? 'Try the failed file again, or take it out.'
      : !note.trim() && !copy.fallback
        ? 'Say what to change.'
        : ''

  const close = () => {
    images.reset()
    setNote('')
    drawer.onClose()
  }

  return {
    /** The reader may give the verdict: its owner, or whoever manages the project, while it is open. */
    canReview: state?.can_review === true,
    isApproved: state?.reviews[0]?.result === 'approved',
    isSaving: give.isPending,
    /** Approving, once confirmed. */
    approval: {
      isOpen: confirmApprove.isOpen,
      open: confirmApprove.onOpen,
      close: confirmApprove.onClose,
      send: () =>
        give.mutate(
          { result: 'approved' },
          {
            onSuccess: () => {
              confirmApprove.onClose()
              toast({ intent: 'success', title: 'Design approved' })
            },
            onError: (error) => {
              confirmApprove.onClose()
              failed(error)
            },
          },
        ),
    },
    changes: {
      isOpen: drawer.isOpen,
      open: drawer.onOpen,
      close,
      note,
      setNote,
      tellTeammate,
      setTellTeammate,
      /** How many design notes are still open, to pass on with the message. */
      openNoteCount: open.length,
      /** The summary's wording: optional once open notes go along. */
      copy,
      passNotes,
      setPassNotes,
      images,
      waitingOn,
      canSend: !waitingOn && !give.isPending,
      send: () => {
        const text = note.trim() || copy.fallback
        give.mutate(
          { result: 'changes_requested', note: text, uploadIds: images.uploadIds },
          {
            onSuccess: () => {
              if (tellTeammate) {
                post.send({
                  body: designNotesMessage(carried, `The design review asked for changes:\n\n${text}`),
                  designNoteIds: carried.map((each) => each.id),
                })
              }
              close()
            },
            onError: failed,
          },
        )
      },
    },
  }
}

export type DesignReviewDecision = ReturnType<typeof useDesignReviewDecision>
