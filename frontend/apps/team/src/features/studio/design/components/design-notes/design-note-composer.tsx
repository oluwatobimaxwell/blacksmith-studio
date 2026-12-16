import { Box, HStack } from '@chakra-ui/react'
import { ImagePlus, MapPin, X } from 'lucide-react'
import { Composer, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import type { DesignNoteComposerState } from '../../hooks/use-design-note-composer'
import { NoteElementChip } from './note-element-chip'
import { NotePictureButton } from './note-picture-button'
import { NotePictureDraft } from './note-picture-draft'
import { NoteSnipButton } from './note-snip-button'

/** A note on the page in the frame, in the chat's composer: the page and width it is kept with above the box, its
 *  screenshot beside the words, and snipping or picking one in the tray. Escape puts it away, keeping the draft. */
export function DesignNoteComposer({ composer }: { composer: DesignNoteComposerState }) {
  return (
    <Box
      onPasteCapture={composer.picture.onPaste}
      onKeyDown={(event) => {
        if (event.key === 'Escape') composer.close()
      }}
    >
      <Composer
        placeholder="What should change on this page? Paste or snip a screenshot to draw on it."
        value={composer.draft}
        onChange={composer.setDraft}
        onSend={({ text }) => composer.submit(text)}
        isSending={composer.isSending}
        allowAttachments={false}
        autoFocus
        sendLabel="Add note"
        minRows={2}
        maxRows={8}
        header={
          <Flex align="center" gap="4px" color="ink.muted" minW={0}>
            <MapPin size={11} aria-hidden />
            <Text fontSize="11.5px" color="ink.muted" noOfLines={1} flex={1}>
              New note on {composer.here}
            </Text>
            {composer.element && <NoteElementChip element={composer.element} onRemove={composer.clearElement} />}
            <Tooltip label="Put it away (Esc)" openDelay={300}>
              <IconButton
                aria-label="Close the note"
                icon={<X size={13} aria-hidden />}
                size="xs"
                variant="ghost"
                onClick={composer.close}
              />
            </Tooltip>
          </Flex>
        }
        context={composer.picture.preview ? <NotePictureDraft picture={composer.picture} /> : undefined}
        dropTarget={{
          accepts: composer.picture.acceptsDrop,
          onDrop: composer.picture.drop,
          label: 'Drop a screenshot to draw on',
          icon: <ImagePlus size={20} aria-hidden />,
        }}
        leftTray={
          <HStack spacing="2px">
            <NoteSnipButton snip={composer.snip} />
            <NotePictureButton onPick={composer.picture.attach} />
          </HStack>
        }
      />
    </Box>
  )
}
