import type { ReactNode } from 'react'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import { useWorkTabs } from '@/shared/hooks'

/** Work's head, on the backlog and the sprints: its title, the open view's actions, and the two views as tabs. */
export function WorkHead({ actions }: { actions?: ReactNode }) {
  return <ShellPageHead title="Work" actions={actions} tabs={useWorkTabs()} />
}
