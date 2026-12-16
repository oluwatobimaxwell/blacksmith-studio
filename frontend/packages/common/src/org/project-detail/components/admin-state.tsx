import type { ReactNode } from 'react'
import { Alert } from '@blacksmith/ui-kit'
import type { ProjectAdmin } from '../hooks/use-project-admin'
import { AdminSkeleton } from './admin-skeleton'

interface Props {
  admin: Pick<ProjectAdmin, 'isLoading' | 'errorMessage'>
  children: ReactNode
}

/** The project's panels once they have loaded, or why they have not. */
export function AdminState({ admin, children }: Props) {
  if (admin.errorMessage) {
    return (
      <Alert intent="danger" title="Couldn't load this project">
        {admin.errorMessage}
      </Alert>
    )
  }
  return admin.isLoading ? <AdminSkeleton /> : children
}
