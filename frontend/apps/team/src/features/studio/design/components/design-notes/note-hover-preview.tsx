import type { ReactNode } from 'react'
import type { DesignNoteStateEnum, UserBrief } from '@blacksmith/api'
import { Box } from '@chakra-ui/react'
import { HoverPreview } from '@blacksmith/common/hover-preview'
import { Avatar, Badge, Flex, Text } from '@blacksmith/ui-kit'
import { DESIGN_NOTE_STATES } from '../../utils/design-note-states'
import { NoteByline } from './note-byline'

interface Props {
  state: DesignNoteStateEnum
  /** Where it is: the file and lines, or the page at its width. */
  place: ReactNode
  text: string
  /** What it is about, under the words: the lines quoted, or the screenshot. */
  extra?: ReactNode
  author: Pick<UserBrief, 'name' | 'avatar_url'> | null | undefined
  createdAt: string
  mover?: string | null
  /** The row it previews. */
  children: ReactNode
}

/** A note's preview while its row is rested on, design note or review comment, as a task's shows on its row: where it
 *  stands and where it is, all it says, what it is about, and who wrote it and when. */
export function NoteHoverPreview({ state, place, text, extra, author, createdAt, mover, children }: Props) {
  const look = DESIGN_NOTE_STATES[state]
  return (
    <HoverPreview
      width="420px"
      header={
        <Flex align="center" gap="sm" minW={0}>
          <Badge intent={look.intent} size="sm" flexShrink={0}>
            {look.label}
          </Badge>
          <Flex align="center" gap="xs" minW={0}>
            {place}
          </Flex>
        </Flex>
      }
      body={
        <Flex direction="column" gap="sm">
          <Text fontSize="13px" color="ink" lineHeight="1.55" whiteSpace="pre-wrap">
            {text}
          </Text>
          {extra}
          <Flex align="center" gap="6px" pt="2px">
            <Avatar
              size="2xs"
              boxSize="16px"
              fontSize="8px"
              name={author?.name || undefined}
              src={author?.avatar_url || undefined}
            />
            <Text as="span" fontSize="11.5px" color="ink.faint">
              <NoteByline author={author} createdAt={createdAt} mover={mover} />
            </Text>
          </Flex>
        </Flex>
      }
    >
      <Box>{children}</Box>
    </HoverPreview>
  )
}
