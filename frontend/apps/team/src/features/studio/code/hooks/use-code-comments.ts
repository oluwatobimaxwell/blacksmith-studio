import { useMemo } from 'react'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'
import type { CodeReference } from '../../composer/utils/code-references'
import type { SidePanel } from '../../side-panel/hooks/use-side-panel'
import type { StudioComposer } from '../../composer/hooks/use-studio-composer'

interface Args {
  composer: StudioComposer
  panel: SidePanel
  teammate: StudioPerson
}

/**
 * Talking to the teammate about the code from where it is read: lines go to it
 * straight away or wait in the composer for the next message, and so do review
 * comments passed on; either way the chat opens beside the page to show it.
 * Null where the reader cannot chat: their comments are kept on the review
 * alone (`useCodeReview`).
 */
export function useCodeComments({ composer, panel, teammate }: Args) {
  const { isDisabled, sendReference, addReference, addCodeNotes } = composer
  const { showChat } = panel
  return useMemo(
    () =>
      isDisabled
        ? null
        : {
            /** Who the notes go to, for their face on the rows. */
            teammate,
            send: (reference: CodeReference) => {
              sendReference(reference)
              showChat()
            },
            attach: (reference: CodeReference) => {
              addReference(reference)
              showChat()
            },
            /** Review comments, waiting in the composer for the next message. */
            attachNotes: (noteIds: readonly string[]) => {
              addCodeNotes(noteIds)
              showChat()
            },
          },
    [isDisabled, teammate, sendReference, addReference, addCodeNotes, showChat],
  )
}

export type CodeComments = NonNullable<ReturnType<typeof useCodeComments>>
