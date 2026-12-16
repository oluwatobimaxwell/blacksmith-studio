import { Link as RouterLink } from 'react-router-dom'
import { FolderGit2, Plus } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { Button } from '@blacksmith/ui-kit'
import { workspaceEmptyCopy } from '../utils'

/** A workspace with no projects: the page's one empty state, with the way to the first project for someone who may
 *  start one. */
export function WorkspaceEmpty({ newProjectHref }: { newProjectHref: string | null }) {
  return (
    <PageEmpty
      icon={<FolderGit2 />}
      {...workspaceEmptyCopy(Boolean(newProjectHref))}
      action={
        newProjectHref ? (
          <Button as={RouterLink} to={newProjectHref} variant="primary" leftIcon={<Plus size={16} aria-hidden />}>
            Set up the first project
          </Button>
        ) : undefined
      }
    />
  )
}
