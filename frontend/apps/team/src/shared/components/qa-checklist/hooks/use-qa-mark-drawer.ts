import { useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { useDirectUpload } from '@/shared/hooks'
import type { QaCaseActions } from './use-qa-case-actions'

/** `failed`: what went wrong, and any evidence. `passed`: proof added to a pass, optional and only when wanted. */
export type QaMarkResult = 'passed' | 'failed'

/**
 * The drawer behind a mark that carries more than a click: a failure, which says what went wrong, or proof added to
 * a pass. The files go to the bucket as they are picked, so marking waits only for the last of them; one that failed
 * is tried again or taken out first.
 */
export function useQaMarkDrawer(actions: QaCaseActions, qaCase: QaCase, result: QaMarkResult) {
  const disclosure = useDisclosure()
  const [note, setNote] = useState(qaCase.note)
  const evidence = useDirectUpload({ purpose: 'qa_evidence', ownerId: qaCase.id })
  const isProof = result === 'passed'
  const missing = isProof
    ? evidence.uploadIds.length === 0
      ? 'Add a screenshot or recording.'
      : ''
    : !note.trim()
      ? 'Say what went wrong.'
      : ''
  const waitingOn = evidence.isUploading
    ? 'Waiting for the files to finish uploading.'
    : evidence.hasFailed
      ? 'Try the failed file again, or take it out.'
      : missing
  const canMark = !waitingOn && !actions.isMarking

  const close = () => {
    evidence.reset()
    disclosure.onClose()
  }

  return {
    isProof,
    isOpen: disclosure.isOpen,
    note,
    setNote,
    evidence,
    canMark,
    isMarking: actions.isMarking,
    /** Why marking is held, or ''. */
    waitingOn,
    open: () => {
      setNote(qaCase.note)
      disclosure.onOpen()
    },
    close,
    mark: () => {
      if (!canMark) return
      actions.markWith(qaCase.id, result, { note: isProof ? '' : note.trim(), uploadIds: evidence.uploadIds }, close)
    },
  }
}

export type QaMarkDrawerState = ReturnType<typeof useQaMarkDrawer>
