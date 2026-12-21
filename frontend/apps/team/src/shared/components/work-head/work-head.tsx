import type { ReactNode } from 'react'
import { ShellPageHead } from '@/shared/components/shell-page-head'
import { useWorkTabs } from '@/shared/hooks'

/** Work's head, on the backlog and the sprints: its title, the open view's actions, and the two views as tabs. */
export function WorkHead({ description, actions }: { description?: ReactNode; actions?: ReactNode }) {
  return <ShellPageHead title="Work" description={description} actions={actions} tabs={useWorkTabs()} />
}
