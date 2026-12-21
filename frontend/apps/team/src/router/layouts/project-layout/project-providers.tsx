import type { ReactNode } from 'react'
import { AppProjectLinks } from '@/shared/project-links'
import { RunDrawerProvider } from '@/shared/components/run-drawer'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'

/** What every frame of a project gives what is in it: the project's links, and the drawer of who is working, above
 *  the frame so going between its shapes does not tear the drawer's subscriptions down and build them again. */
export function ProjectProviders({ projectId, children }: { projectId: string; children: ReactNode }) {
  const p = useBuildPath()
  return (
    <AppProjectLinks>
      <RunDrawerProvider
        projectId={projectId}
        taskHref={(sprintId, taskId) => p.build(Path.TaskDetail, { sprintId, taskId })}
      >
        {children}
      </RunDrawerProvider>
    </AppProjectLinks>
  )
}
