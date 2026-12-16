import { useMemo } from 'react'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'
import type { SidePanel } from '../../side-panel/hooks/use-side-panel'
import type { StudioComposer } from '../../composer/hooks/use-studio-composer'

/** The skill that gets the work showing in Previews. */
const FIX_PREVIEW = '/fix-preview'

interface Args {
  composer: StudioComposer
  panel: SidePanel
  teammate: StudioPerson
}

/** The Previews page's ways to the teammate: design notes passed on, waiting in the composer as chips for the next
 *  message, with the chat opened in the panel to write it; and the skill that fixes a preview that can't be shown, put in
 *  the composer for the reader to send, as every skill is. Null where the reader cannot chat. */
export function useDesignNotesToChat({ composer, panel, teammate }: Args) {
  const { isDisabled, addDesignNotes, fillCommand } = composer
  const { showChat } = panel
  return useMemo(
    () =>
      isDisabled
        ? null
        : {
            /** Who the notes go to, for their face on the rows. */
            teammate,
            attach: (noteIds: readonly string[]) => {
              addDesignNotes(noteIds)
              showChat()
            },
            fixPreview: () => {
              fillCommand(FIX_PREVIEW)
              showChat()
            },
          },
    [isDisabled, teammate, addDesignNotes, fillCommand, showChat],
  )
}

export type DesignNotesToChat = NonNullable<ReturnType<typeof useDesignNotesToChat>>
