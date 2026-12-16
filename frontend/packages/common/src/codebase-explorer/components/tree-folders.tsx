import { Box } from '@chakra-ui/react'
import type { TaskPrFile } from '@blacksmith/api'
import { Flex, Skeleton, Text } from '@blacksmith/ui-kit'
import { useCodebaseEntries, type CodebaseSource } from '../../queries/projects'
import { joinPath, treeIndent } from '../utils'
import { TreeFileRow } from './tree-file-row'
import { TreeFolderRow } from './tree-folder-row'

export interface TreeFoldersProps {
  source: CodebaseSource
  /** The folder listed, from the repository root; empty for the root. */
  path: string
  depth: number
  /** The file currently open, so its row can mark itself. */
  activePath: string | null
  onOpenFile: (path: string) => void
  /** The files a change touched, by path, with what it did to each. */
  changes?: ReadonlyMap<string, TaskPrFile>
  /** The same changes, by every folder that holds them. */
  folderChanges?: ReadonlyMap<string, TaskPrFile[]>
  /** Its files and folders can be dragged out, by path. */
  canDrag?: boolean
}

/** One folder's contents, fetched when it is shown. */
export function TreeFolders({
  source,
  path,
  depth,
  activePath,
  onOpenFile,
  changes,
  folderChanges,
  canDrag,
}: TreeFoldersProps) {
  const { data, isLoading, errorMessage } = useCodebaseEntries(source, path)

  if (isLoading) {
    return (
      <Flex direction="column" gap="sm" py="sm" pl={treeIndent(depth)}>
        <Skeleton h="15px" w="60%" borderRadius="sm" />
        <Skeleton h="15px" w="45%" borderRadius="sm" />
      </Flex>
    )
  }

  if (errorMessage) {
    // A folder that will not open is worth saying so about where it
    // sits, rather than collapsing back as though nothing happened.
    return (
      <Text fontSize="12.5px" color="ink.faint" pl={treeIndent(depth)} py="xs">
        {errorMessage}
      </Text>
    )
  }

  return (
    <Box>
      {(data?.entries ?? []).map((entry) => {
        const entryPath = joinPath(path, entry.name)
        return entry.type === 'dir' ? (
          <TreeFolderRow
            key={entry.name}
            name={entry.name}
            source={source}
            path={entryPath}
            depth={depth}
            activePath={activePath}
            onOpenFile={onOpenFile}
            changes={changes}
            folderChanges={folderChanges}
            canDrag={canDrag}
          />
        ) : (
          <TreeFileRow
            key={entry.name}
            name={entry.name}
            depth={depth}
            isActive={activePath === entryPath}
            change={changes?.get(entryPath)}
            onClick={() => onOpenFile(entryPath)}
            dragPath={canDrag ? entryPath : undefined}
          />
        )
      })}

      {data?.truncated && (
        <Text fontSize="12.5px" color="ink.faint" pl={treeIndent(depth + 1)} py="xs">
          Too many files to list them all.
        </Text>
      )}
    </Box>
  )
}
