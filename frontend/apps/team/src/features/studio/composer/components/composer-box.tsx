import { Composer, type ComposerProps } from '@blacksmith/ui-kit'
import { useDraft } from '@/stores'
import { leadingSkill } from '../utils/leading-skill'

type Props = Omit<ComposerProps, 'value' | 'command'> & {
  /** Whose draft it shows: the chat's. */
  draftId: string
}

/** The box itself, the only part of the composer that reads the draft: a keystroke redraws it, and the tray, the chips
 *  and the pickers handed to it stay as they were. The skill the draft starts with is highlighted. */
export function ComposerBox({ draftId, ...props }: Props) {
  const draft = useDraft(draftId)
  return <Composer value={draft} command={leadingSkill(draft)} {...props} />
}
