import { Palette } from 'lucide-react'
import { ChatCard, ChatCardRow, Flex, Text } from '@blacksmith/ui-kit'
import type { SentDesignNote } from '../utils/notes-in-message'

interface Props {
  notes: readonly SentDesignNote[]
  isSending?: boolean
}

/** The design notes a message passed on, above its words: each where it was seen and what was noted. */
export function SentDesignNotes({ notes, isSending = false }: Props) {
  return (
    <Flex direction="column" align="flex-end" gap="sm" w="full" opacity={isSending ? 0.7 : 1}>
      {notes.map((note) => (
        <ChatCard key={note.ref} icon={Palette} title="Design note" description={note.where || undefined}>
          {note.text && (
            <ChatCardRow>
              <Text fontSize="13.5px" lineHeight="1.6" color="ink" whiteSpace="pre-wrap" wordBreak="break-word">
                {note.text}
              </Text>
            </ChatCardRow>
          )}
        </ChatCard>
      ))}
    </Flex>
  )
}
