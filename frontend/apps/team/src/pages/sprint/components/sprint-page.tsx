import type { Sprint } from '@blacksmith/api'
import { ShellPage } from '@blacksmith/common/shell-page'
import { SPRINT_WIDEN_KEY } from '@/shared/utils'
import { useSprintWorkspace } from '../hooks'
import { SprintBody } from './sprint-body'
import { SprintPageHead } from './sprint-page-head'

/** A sprint as a page of its own: its head, then its tasks or its dashboard. It can be widened to the whole screen,
 *  and stays so for every sprint. */
export function SprintPage({ sprint, onDeleted }: { sprint: Sprint; onDeleted: () => void }) {
  const ws = useSprintWorkspace({ sprint, onDeleted })
  return (
    <ShellPage widenKey={SPRINT_WIDEN_KEY} hasOwnWidthToggle header={<SprintPageHead sprint={sprint} ws={ws} />}>
      <SprintBody sprint={sprint} ws={ws} />
    </ShellPage>
  )
}
