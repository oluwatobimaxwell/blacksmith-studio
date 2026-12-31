import { FolderGit2, LayoutGrid, Plus } from 'lucide-react'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import type { ChatCodebase } from '@blacksmith/api'
import { hintOf, iconOf } from '../../components/pane-switcher/utils/switcher-row-parts'
import { appLogoOr } from '../../apps/utils/app-icon'

/** The repository's id among the explorer's codebases; each app's is its own id. */
export const REPOSITORY = ''

/** The switcher's one-line rows for the codebases the server lists: the repository, with its branch at the end, the
 *  apps the chat works on, and those it could, marked Add since picking adds them. */
export function codebaseChoices(codebases: readonly ChatCodebase[], branch: string): SwitcherItem[] {
  return codebases.map((codebase) =>
    codebase.kind === 'repository'
      ? {
          id: REPOSITORY,
          label: codebase.name,
          keywords: branch,
          avatar: iconOf(FolderGit2),
          trailing: hintOf(branch || 'Default branch'),
        }
      : {
          id: codebase.id ?? '',
          label: codebase.name,
          avatar: appLogoOr(codebase.logo_url, iconOf(codebase.on_chat ? LayoutGrid : Plus)),
          trailing: codebase.on_chat ? undefined : hintOf('Add'),
        },
  )
}
