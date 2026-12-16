import type { DragEvent, ReactNode } from 'react'
import type { DesignNoteStateEnum, UserBrief } from '@blacksmith/api'
import { Box, Grid } from '@chakra-ui/react'
import { Avatar, Flex, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import { DESIGN_NOTE_STATES } from '../../utils/design-note-states'
import { NOTE_ROW_COLUMNS } from '../../utils/note-row-columns'

interface Props {
  state: DesignNoteStateEnum
  /** Where it is: the file and lines, or the page at its width. */
  place: ReactNode
  /** What it says, on one line. */
  text: ReactNode
  author: Pick<UserBrief, 'name' | 'avatar_url'> | null | undefined
  createdAt: string
  /** What can be done with it, shown on hover. */
  actions: ReactNode
  /** Picks it up to drop on the chat; left out where it cannot go there. */
  onDragStart?: (event: DragEvent) => void
}

/** A note as one row of the review table, design note or review comment, its columns lined up with every other row's.
 *  Its actions show on hover (always on a touch screen, and always for a fix waiting to be confirmed), and it is picked
 *  up onto the chat where it can go. */
export function NoteRow({ state, place, text, author, createdAt, actions, onDragStart }: Props) {
  const look = DESIGN_NOTE_STATES[state]
  const canDrag = !!onDragStart
  return (
    <Grid
      templateColumns={NOTE_ROW_COLUMNS}
      alignItems="center"
      columnGap={{ base: 'sm', md: 'md' }}
      px={{ base: 'md', md: 'lg' }}
      py="6px"
      minH="44px"
      borderTopWidth="1px"
      borderColor="border.subtle"
      opacity={look.isDim ? 0.6 : 1}
      transition="background-color 0.12s ease"
      _hover={{ bg: 'surface.subtle' }}
      draggable={canDrag}
      onDragStart={onDragStart}
      cursor={canDrag ? 'grab' : undefined}
      sx={{
        '& .note-actions:not([data-always])': { opacity: 0, transition: 'opacity 120ms ease' },
        '&:hover .note-actions, &:focus-within .note-actions': { opacity: 1 },
        '@media (hover: none)': { '& .note-actions': { opacity: 1 } },
      }}
    >
      <Box w="6px" h="6px" borderRadius="full" bg={look.dot} role="img" aria-label={look.label} />
      <Flex align="center" gap="xs" minW={0}>
        {place}
      </Flex>
      <Box minW={0}>{text}</Box>
      <Box display={{ base: 'none', md: 'block' }}>
        <Avatar
          size="xs"
          boxSize="22px"
          name={author?.name || undefined}
          src={author?.avatar_url || undefined}
          title={author?.name || 'Someone'}
        />
      </Box>
      <Text
        as="span"
        display={{ base: 'none', md: 'block' }}
        fontSize="12px"
        color="ink.faint"
        textAlign="right"
        whiteSpace="nowrap"
      >
        {formatRelativeTime(createdAt)}
      </Text>
      {actions}
    </Grid>
  )
}
