import type { CodeNote } from '@blacksmith/api'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import { Flex, Text } from '@blacksmith/ui-kit'
import { lineRangeLabel } from '../../../composer/utils/code-references'
import { splitPath } from '../../../utils/split-path'

interface Props {
  note: CodeNote
  /** Opens the file at the comment's lines. */
  onShow: () => void
}

/** Which file and lines a comment is on, quiet, opening them. */
export function CodeNotePlace({ note, onShow }: Props) {
  const { name } = splitPath(note.path)
  return (
    <Flex
      as="button"
      onClick={onShow}
      align="center"
      gap="5px"
      minW={0}
      flexShrink={1}
      color="ink.muted"
      title={note.path}
      _hover={{ color: 'ink' }}
      sx={{ '& svg, & img': { width: '12px', height: '12px' } }}
    >
      <Flex flexShrink={0} opacity={0.8}>
        <FileIcon name={note.path} />
      </Flex>
      <Text as="span" fontSize="11.5px" fontFamily="mono" color="inherit" noOfLines={1} minW={0}>
        {name} {lineRangeLabel(note.start_line, note.end_line)}
      </Text>
    </Flex>
  )
}
