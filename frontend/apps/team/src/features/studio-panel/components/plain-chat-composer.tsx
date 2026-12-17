import { ComposerBox } from '@/features/studio/composer/components/composer-box'
import { MAX_FILE_BYTES, MAX_FILES, MAX_PICTURE_BYTES } from '@/features/studio/composer/utils/attachment-limits'
import type { PlainChatComposerState } from '../hooks/use-plain-chat-composer'
import type { PlainChatAttached } from '../hooks/use-plain-chat-attached'
import { PlainChatChips } from './plain-chat-chips'

interface Props {
  composer: PlainChatComposerState
  attached: PlainChatAttached
}

const PLACEHOLDER = 'Ask the agent…'

/** The studio's box writing to a plain chat: files, and what waits for the next message above it. No skills, quick
 *  actions, branch or session: a plain chat changes no code. */
export function PlainChatComposer({ composer, attached }: Props) {
  return (
    <ComposerBox
      placeholder={PLACEHOLDER}
      draftId={composer.draftId}
      onChange={composer.setDraft}
      onSend={({ text, attachments }) => composer.sendDraft(text, attachments)}
      context={composer.hasContext ? <PlainChatChips attached={attached} /> : undefined}
      hasContext={composer.hasContext}
      allowAttachments={!composer.isDisabled}
      maxAttachments={MAX_FILES}
      maxFileSize={MAX_FILE_BYTES}
      maxImageSize={MAX_PICTURE_BYTES}
      disabled={composer.isDisabled}
      disabledReason={composer.disabledReason}
      minRows={1}
      maxRows={8}
    />
  )
}
