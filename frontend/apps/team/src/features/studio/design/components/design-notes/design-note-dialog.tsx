import { Box } from '@chakra-ui/react'
import { Pencil } from 'lucide-react'
import type { DesignNote, DesignNoteStateEnum } from '@blacksmith/api'
import { Button, Dialog, Flex, Text } from '@blacksmith/ui-kit'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'
import { DESIGN_NOTE_STATES } from '../../utils/design-note-states'
import { closeThen } from '../../utils/close-then'
import { designNoteMover } from '../../utils/design-note-mover'
import { DesignNoteActions } from './design-note-actions'
import { DesignNotePlace } from './design-note-place'
import { NoteByline } from './note-byline'
import { NotePictureLarge } from './note-picture-large'

interface Props {
  note: DesignNote
  isOpen: boolean
  onClose: () => void
  canReview: boolean
  onMove: (next: DesignNoteStateEnum) => void
  onShow?: () => void
  onDraw?: () => void
  onSend?: () => void
  teammate?: StudioPerson
}

/** One note opened from its card: where it stands, who wrote it and when, all of what they wrote, its screenshot
 *  large, the page it was seen on, and what can be done with it. Doing any of it closes the note. */
export function DesignNoteDialog({
  note,
  isOpen,
  onClose,
  canReview,
  onMove,
  onShow,
  onDraw,
  onSend,
  teammate,
}: Props) {
  const state = DESIGN_NOTE_STATES[note.state]
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      title={
        <Flex align="center" gap="sm">
          <Box aria-hidden w="8px" h="8px" borderRadius="full" bg={state.dot} />
          {state.label}
        </Flex>
      }
      description={<NoteByline author={note.author} createdAt={note.created_at} mover={designNoteMover(note)} />}
      footer={
        <Flex w="full" align="center" justify="space-between" gap="sm">
          <Box minW={0}>
            <DesignNotePlace note={note} onShow={closeThen(onClose, onShow)} />
          </Box>
          <Flex align="center" gap="xs">
            {onDraw && (
              <Button
                size="xs"
                h="22px"
                px="6px"
                fontSize="11.5px"
                variant="subtle"
                leftIcon={<Pencil size={12} aria-hidden />}
                onClick={closeThen(onClose, onDraw)}
              >
                Draw on it
              </Button>
            )}
            {canReview && (
              <DesignNoteActions
                state={note.state}
                onMove={(next) => {
                  onClose()
                  onMove(next)
                }}
                onSend={closeThen(onClose, onSend)}
                teammate={teammate}
              />
            )}
          </Flex>
        </Flex>
      }
    >
      <Flex direction="column" gap="md" pb="sm">
        <Text
          fontSize="14px"
          color="ink"
          lineHeight="1.6"
          whiteSpace="pre-wrap"
          textDecoration={state.isDim ? 'line-through' : undefined}
        >
          {note.text}
        </Text>
        {note.picture_url && <NotePictureLarge url={note.picture_url} />}
      </Flex>
    </Dialog>
  )
}
