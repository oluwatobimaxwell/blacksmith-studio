import type { TaskPrFile } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { useCodeCommentsContext } from '../../../code/components/code-comments/code-comments-context'
import { ChangedFileRow } from './changed-file-row'

interface Props {
  files: TaskPrFile[]
  /** The file whose diff is shown alone. */
  activePath: string | null
  onOpenFile: (path: string) => void
  /** Whether a file has been read, for its tick. */
  isViewed?: (file: TaskPrFile) => boolean
}

/** The files the ticket's change touches, each opening its diff. */
export function ChangedFilesList({ files, activePath, onOpenFile, isViewed }: Props) {
  const canDrag = useCodeCommentsContext() !== null
  if (files.length === 0) {
    return (
      <Text fontSize="13px" color="ink.faint" px="sm" py="md">
        Nothing on this ticket's branch differs from the default branch yet.
      </Text>
    )
  }
  return (
    <Flex direction="column">
      {files.map((file) => (
        <ChangedFileRow
          key={file.path}
          file={file}
          isActive={file.path === activePath}
          onOpen={() => onOpenFile(file.path)}
          canDrag={canDrag}
          isViewed={isViewed?.(file) ?? false}
        />
      ))}
    </Flex>
  )
}
