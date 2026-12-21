import { useEffect, useState } from 'react'
import type { PickedElement } from '@blacksmith/snip-agent/protocol'
import { useDisclosure } from '@blacksmith/ui-kit'
import { leadingSkill } from '@/features/studio/composer/utils/leading-skill'
import { pickedElementLine } from '../utils/picked-element-line'

/** An element picked on the artifact, with its picture, to ask the change of. */
export interface AskedElement {
  element: PickedElement
  /** Its picture as drawn on the page, and as a link the box can show. */
  picture: File
  pictureUrl: string
}

/** The box over an artifact's floating bar where a change is asked of the agent: open or not, what is typed, the
 *  element picked for it if any, the skill it runs if it starts with one, and sending it, which empties and closes it. Not available where nobody can be
 *  asked (`onAsk` left out). */
export function useAskAgentBox(onAsk: ((request: string, picture?: File) => void) | undefined) {
  const box = useDisclosure()
  const [request, setRequest] = useState('')
  const [asked, setAsked] = useState<AskedElement | null>(null)
  const text = request.trim()

  // A picture kept as a link is let go once it is no longer shown.
  useEffect(
    () => () => {
      if (asked) URL.revokeObjectURL(asked.pictureUrl)
    },
    [asked],
  )

  return {
    isAvailable: onAsk !== undefined,
    isOpen: box.isOpen,
    toggle: box.onToggle,
    close: box.onClose,
    request,
    setRequest,
    command: leadingSkill(request),
    asked,
    /** An element picked on the artifact: the box opens on it, to describe the change. */
    askAbout: (element: PickedElement, picture: ArrayBuffer) => {
      const file = new File([picture], 'picked-element.png', { type: 'image/png' })
      setAsked({ element, picture: file, pictureUrl: URL.createObjectURL(file) })
      box.onOpen()
    },
    forgetElement: () => setAsked(null),
    /** The box opened on `text`, for the rest of the request to be added before it is sent. */
    prefill: (text: string) => {
      setRequest(text)
      box.onOpen()
    },
    canSend: text.length > 0,
    send: () => {
      if (!text || !onAsk) return
      onAsk(asked ? `${text}\n\n${pickedElementLine(asked.element)}` : text, asked?.picture)
      setRequest('')
      setAsked(null)
      box.onClose()
    },
  }
}

export type AskAgentBoxState = ReturnType<typeof useAskAgentBox>
