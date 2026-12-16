import { useMemo } from 'react'
import type { TaskPrFile } from '@blacksmith/api'
import type { CodebaseSource } from '../../queries/projects'
import { changesByFolder } from '../utils'
import { TreeFolders } from './tree-folders'

interface CodebaseTreeProps {
  /** The project's checkout, or one ticket's branch. */
  source: CodebaseSource
  /** The file currently open, so the row can mark itself. */
  activePath: string | null
  onOpenFile: (path: string) => void
  /** The files a change touched, by path: each shows its lines added and removed, and a folder the totals of the files inside it. */
  changes?: ReadonlyMap<string, TaskPrFile>
  /** Files and folders can be dragged out, by path: into a composer, to point at them. */
  canDrag?: boolean
}

/**
 * The repository, one folder at a time.
 *
 * Lazy on purpose: a folder fetches its own contents the first time
 * somebody opens it, which keeps one request proportional to one
 * click. A whole-tree walk would be one request proportional to the
 * repository, and the repositories this is for have a `node_modules`
 * in them.
 *
 * Each folder owns its own query, so React Query holds them
 * separately and collapsing then reopening costs nothing.
 */
export function CodebaseTree({ source, activePath, onOpenFile, changes, canDrag = false }: CodebaseTreeProps) {
  const folderChanges = useMemo(() => changesByFolder(changes), [changes])
  return (
    <TreeFolders
      source={source}
      path=""
      depth={0}
      activePath={activePath}
      onOpenFile={onOpenFile}
      changes={changes}
      folderChanges={folderChanges}
      canDrag={canDrag}
    />
  )
}
