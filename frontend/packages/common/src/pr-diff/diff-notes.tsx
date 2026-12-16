import { Flex } from '@chakra-ui/react'
import { Avatar, Text, useLayerStyle } from '@blacksmith/ui-kit'
import type { ReviewFinding } from '@blacksmith/api'
import { DiffNote } from './diff-note'
import type { DiffReviewer } from './diff-reviewer'

interface Props {
  notes: readonly ReviewFinding[]
  /** Drawn beside the notes when the caller knows who wrote them. */
  reviewer?: DiffReviewer | null
}

/** The reviewer's notes on one line, or on a file where they could not be put on a line. */
export function DiffNotes({ notes, reviewer }: Props) {
  const notesStyle = useLayerStyle('diffNotes')
  return (
    <Flex gap="md" px="md" py="sm" bg="surface.paper" borderLeftWidth="3px" borderColor="warning" sx={notesStyle}>
      {reviewer && <Avatar size="xs" name={reviewer.name} src={reviewer.avatarUrl || undefined} flexShrink={0} />}
      <Flex direction="column" gap="md" flex={1} minW={0}>
        {reviewer && (
          <Text as="span" fontSize="12.5px" fontWeight={500} color="ink" fontFamily="body">
            {reviewer.name}
          </Text>
        )}
        {notes.map((finding, index) => (
          <DiffNote key={`${finding.line}-${index}`} finding={finding} />
        ))}
      </Flex>
    </Flex>
  )
}
