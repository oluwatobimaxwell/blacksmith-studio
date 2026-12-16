import { CircleCheck } from 'lucide-react'
import type { TaskPrFile } from '@blacksmith/api'
import { fileStatusMeta, LineCounts } from '@blacksmith/common'
import { FileIcon, startCodePathDrag } from '@blacksmith/common/codebase-explorer'
import { Flex, Text } from '@blacksmith/ui-kit'
import { splitPath } from '../../../utils/split-path'

interface Props {
  file: TaskPrFile
  isActive: boolean
  onOpen: () => void
  /** It can be dragged onto the chat, to point at it. */
  canDrag?: boolean
  /** It has been read: ticked, and quieter than the files still to read. */
  isViewed?: boolean
}

/** One changed file: its name in full with its folder muted beside it, what happened to it, and the lines added and
 *  removed; ticked and quieter once viewed. The folder gives way first when the column is narrow. */
export function ChangedFileRow({ file, isActive, onOpen, canDrag = false, isViewed = false }: Props) {
  const { name, folder } = splitPath(file.path)
  const status = fileStatusMeta(file.status)
  return (
    <Flex
      as="button"
      type="button"
      onClick={onOpen}
      draggable={canDrag || undefined}
      onDragStart={canDrag ? (e) => startCodePathDrag(e.dataTransfer, { path: file.path, isFolder: false }) : undefined}
      aria-label={file.path}
      aria-current={isActive || undefined}
      title={file.path}
      align="center"
      gap="xs"
      w="full"
      textAlign="left"
      px="sm"
      py="7px"
      borderRadius="sm"
      color={isActive ? 'ink' : 'ink.muted'}
      opacity={isViewed && !isActive ? 0.6 : 1}
      bg={isActive ? 'surface.subtle' : 'transparent'}
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      {isViewed ? (
        <Flex color="success" flexShrink={0} aria-label="Viewed">
          <CircleCheck size={15} aria-hidden />
        </Flex>
      ) : (
        <FileIcon name={file.path} inInk={file.status === 'removed'} />
      )}
      <Flex align="baseline" gap="sm" minW={0} flex={1}>
        <Text
          as="span"
          fontSize="13px"
          fontFamily="mono"
          flexShrink={0}
          maxW="100%"
          noOfLines={1}
          textDecoration={file.status === 'removed' ? 'line-through' : undefined}
        >
          {name}
        </Text>
        {folder && (
          <Text as="span" fontSize="11.5px" fontFamily="mono" color="ink.faint" noOfLines={1} minW={0}>
            {folder}
          </Text>
        )}
      </Flex>
      <LineCounts files={[file]} fontSize="10px" />
      <Text
        as="span"
        fontSize="11px"
        fontFamily="mono"
        fontWeight={600}
        color={status.color}
        w="12px"
        textAlign="center"
        flexShrink={0}
        title={status.label ?? 'Modified'}
      >
        {status.letter}
      </Text>
    </Flex>
  )
}
