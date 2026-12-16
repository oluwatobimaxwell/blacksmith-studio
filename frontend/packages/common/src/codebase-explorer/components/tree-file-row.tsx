import { Box } from '@chakra-ui/react'
import type { TaskPrFile } from '@blacksmith/api'
import { LineCounts } from '../../pr-diff'
import { FileIcon } from './file-icon'
import { TreeRow } from './tree-row'

interface TreeFileRowProps {
  name: string
  depth: number
  isActive: boolean
  /** What the change did to it, when it changed. */
  change?: TaskPrFile
  onClick: () => void
  /** Its path, given where it can be dragged out. */
  dragPath?: string
}

/** A file in the tree. Where a folder's chevron goes, a blank, so names line up whatever the row is. */
export function TreeFileRow({ name, depth, isActive, change, onClick, dragPath }: TreeFileRowProps) {
  return (
    <TreeRow
      depth={depth}
      onClick={onClick}
      icon={<Box w="15px" />}
      secondaryIcon={<FileIcon name={name} />}
      label={name}
      isActive={isActive}
      trailing={change && <LineCounts files={[change]} fontSize="10px" />}
      dragged={dragPath ? { path: dragPath, isFolder: false } : undefined}
    />
  )
}
