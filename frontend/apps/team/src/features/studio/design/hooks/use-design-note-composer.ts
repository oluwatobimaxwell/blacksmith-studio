import { useState } from 'react'
import { designNoteWhere } from '../utils/design-note-where'
import { type ScreenWidth } from '@/shared/utils/screen-widths'
import { type FrameAgentLink } from '../utils/snip'
import { useChatDesignReview, useWriteDesignNote, type ChatTarget } from '@/api/hooks/chat'
import type { PickedElement } from '@blacksmith/snip-agent/protocol'
import { useNotePicture } from './use-note-picture'
import { usePick } from './use-pick'
import { useSnip } from './use-snip'
import { useFailureToast } from '@blacksmith/common/hooks'

/**
 * Writing a note from the Design page: a composer opened over the frame from its floating bar, kept with the page and
 * width the frame shows, with a screenshot pasted, dropped, picked or snipped from the page, and the element it was
 * picked from. A snip or a pick opens the composer with it, ready to say what it shows. Only for whoever can review
 * the design.
 */
/** The page the frame shows and its width, where a note written now is kept. */
interface Place {
  address: string
  width: ScreenWidth
}

export function useDesignNoteComposer(target: ChatTarget, place: Place, agent: FrameAgentLink | null = null) {
  const { state } = useChatDesignReview(target)
  const write = useWriteDesignNote(target)
  const picture = useNotePicture(target)
  const [isOpen, setIsOpen] = useState(false)
  const snip = useSnip({
    agent,
    onSnipped: (file) => {
      setIsOpen(true)
      picture.attach(file)
    },
  })
  const [element, setElement] = useState<PickedElement | null>(null)
  const pick = usePick({
    agent,
    onPicked: (file, picked) => {
      setIsOpen(true)
      picture.attach(file, { draw: false })
      setElement(picked)
    },
  })
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const failed = useFailureToast()('Could not add the note')

  return {
    canWrite: state?.can_review === true,
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    draft,
    setDraft,
    picture,
    snip,
    pick,
    /** The element the note was picked from, kept with it; null when it was not. */
    element,
    clearElement: () => setElement(null),
    isSending: isSending || write.isPending,
    /** Where a note written now is kept: the page in the frame and its width. */
    here: designNoteWhere({ page_url: place.address, width: place.width }),
    submit: (text: string) => {
      if (!text.trim() || isSending) return
      setIsSending(true)
      picture.send({
        onSuccess: (attached) =>
          write.mutate(
            { text, page_url: place.address, width: place.width, ...attached, ...(element ? { element } : {}) },
            {
              onSuccess: () => {
                setDraft('')
                picture.clear()
                setElement(null)
                setIsOpen(false)
              },
              onError: failed,
            },
          ),
        onError: failed,
        onSettled: () => setIsSending(false),
      })
    },
  }
}

export type DesignNoteComposerState = ReturnType<typeof useDesignNoteComposer>
