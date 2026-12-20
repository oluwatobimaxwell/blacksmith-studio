import { FolderGit2, LayoutGrid, Plus } from 'lucide-react'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import type { ChatCodebase } from '@blacksmith/api'

/** The repository's id among the explorer's codebases; each app's is its own id. */
export const REPOSITORY = ''

/** The switcher's rows for the codebases the server lists: the repository, the apps the chat works on, and those it
 *  could, which picking adds. */
export function codebaseChoices(codebases: readonly ChatCodebase[], branch: string): SwitcherItem[] {
  return codebases.map((codebase) =>
    codebase.kind === 'repository'
      ? {
          id: REPOSITORY,
          label: codebase.name,
          description: branch || 'Default branch',
          avatar: <FolderGit2 size={14} aria-hidden />,
        }
      : {
          id: codebase.id ?? '',
          label: codebase.name,
          description: codebase.on_chat ? 'Studio app' : 'Studio app, adds it to this chat',
          avatar: codebase.on_chat ? <LayoutGrid size={14} aria-hidden /> : <Plus size={14} aria-hidden />,
        },
  )
}
