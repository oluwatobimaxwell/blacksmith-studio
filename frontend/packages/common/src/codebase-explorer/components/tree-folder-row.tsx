import { useState } from 'react'
import { ChevronDown, ChevronRight, Folder } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { LineCounts } from '../../pr-diff'
import type { TreeFoldersProps } from './tree-folders'
import { TreeFolders } from './tree-folders'
import { TreeRow } from './tree-row'

interface TreeFolderRowProps extends TreeFoldersProps {
  name: string
}

/** A folder in the tree, which fetches what is in it the first time it is opened. */
export function TreeFolderRow({ name, ...folder }: TreeFolderRowProps) {
  const { path, depth, activePath, folderChanges, canDrag } = folder
  const inside = folderChanges?.get(path) ?? []
  // Opens containing the file that is already open, so a link into a
  // nested file arrives with its folders unfolded.
  const [isOpen, setOpen] = useState(() => !!activePath && activePath.startsWith(`${path}/`))

  return (
    <Box>
      <TreeRow
        depth={depth}
        onClick={() => setOpen((open) => !open)}
        icon={isOpen ? <ChevronDown size={15} aria-hidden /> : <ChevronRight size={15} aria-hidden />}
        secondaryIcon={<Folder size={15} aria-hidden />}
        label={name}
        ariaExpanded={isOpen}
        trailing={inside.length > 0 && <LineCounts files={inside} fontSize="10px" />}
        dragged={canDrag ? { path, isFolder: true } : undefined}
      />
      {/* Mounted only once opened, which is what makes the fetch
          lazy rather than merely hidden. */}
      {isOpen && <TreeFolders {...folder} depth={depth + 1} />}
    </Box>
  )
}
