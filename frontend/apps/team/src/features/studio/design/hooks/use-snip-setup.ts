import { useState } from 'react'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useToast } from '@blacksmith/ui-kit'
import { usePostChatMessage, type ChatTarget } from '@/api/hooks/chat'
import { useDesignNotesChat } from '../components/design-notes/design-notes-chat-context'
import { snipSetupPrompt } from '../utils/snip-setup'

/** The Design page's help for a site without the snip script: its drawer, and asking the teammate to put the script
 *  on the site, for whoever may chat with it. */
export function useSnipSetup(target: ChatTarget, address: string) {
  const [isOpen, setIsOpen] = useState(false)
  const chat = useDesignNotesChat()
  const post = usePostChatMessage(target)
  const toast = useToast()
  const failed = useFailureToast()
  const origin = window.location.origin
  const prompt = snipSetupPrompt(origin, address)

  const ask = () =>
    post.send(
      { body: prompt },
      {
        onSuccess: () => {
          setIsOpen(false)
          toast({ intent: 'success', title: `Asked ${chat?.teammate.name ?? 'the agent'} to set it up` })
        },
        onError: failed('Not sent'),
      },
    )

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    prompt,
    origin,
    /** The teammate's name, for whoever may ask it; null for anyone else, who can copy the prompt instead. */
    teammateName: chat?.teammate.name ?? null,
    ask,
    isAsking: post.isPending,
  }
}

export type SnipSetup = ReturnType<typeof useSnipSetup>
