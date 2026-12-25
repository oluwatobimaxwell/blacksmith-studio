import type { ReactNode } from 'react'
import { AppProjectLinks } from '@/shared/project-links'
import { RunDrawerProvider } from '@/shared/components/run-drawer'
import { TicketDrawer } from '@/features/ticket-drawer'
import { useStableCallback } from '@/shared/hooks'
import { useTicketDrawer } from '@/shared/ticket-link'

/** What every frame of a project gives what is in it: the project's links, the drawer of who is working, and the drawer
 *  a ticket opens in from anywhere, above the frame so going between its shapes does not tear them down and build them
 *  again. */
export function ProjectProviders({ projectId, children }: { projectId: string; children: ReactNode }) {
  const { hrefOf } = useTicketDrawer()
  const taskHref = useStableCallback((_sprintId: string, taskId: string) => hrefOf(taskId))
  return (
    <AppProjectLinks>
      <RunDrawerProvider
        projectId={projectId}
        taskHref={taskHref}
      >
        {children}
        <TicketDrawer />
      </RunDrawerProvider>
    </AppProjectLinks>
  )
}
