import { Box } from '@chakra-ui/react'
import { FolderGit2, LayoutGrid, Plus, type LucideIcon } from 'lucide-react'
import { Text } from '@ui-kit/atoms'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import type { ChatCodebase } from '@blacksmith/api'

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
          avatar: iconOf(codebase.on_chat ? LayoutGrid : Plus),
          trailing: codebase.on_chat ? undefined : hintOf('Add'),
        },
  )
}

function iconOf(Icon: LucideIcon) {
  return (
    <Box as="span" display="flex" color="ink.muted">
      <Icon size={13} aria-hidden />
    </Box>
  )
}

function hintOf(text: string) {
  return (
    <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1} maxW="120px">
      {text}
    </Text>
  )
}
