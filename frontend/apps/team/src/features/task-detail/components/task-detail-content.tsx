import { Alert } from '@blacksmith/ui-kit'
import type { TaskView } from '../hooks/use-task-view'
import type { TaskChat } from '../utils/task-chat'
import { TaskBody } from './task-body'
import { TaskCaseDrawer } from './task-case-drawer'
import { TaskLayout } from './task-layout'
import { TaskSkeleton } from './task-skeleton'
import { TaskTabs } from './task-tabs'

interface Props {
  view: TaskView
  /** Shown beside another chat: the next step puts the ticket in that one. */
  chat?: TaskChat
  /** Whether its facts' rail is shown beside the work, as the bar above says. */
  isRailOpen: boolean
}

/** One ticket, whole, wherever it is opened: what is wrong loading it, its skeleton while it loads, then its work beside
 *  its facts, its discussion, the test case opened from it in a drawer over it, and the dialog that closes it. */
export function TaskDetailContent({ view, chat, isRailOpen }: Props) {
  const { task } = view
  return (
    <>
      {view.errorMessage && (
        <Alert intent="danger" m="lg">
          {view.errorMessage}
        </Alert>
      )}
      {!task ? (
        view.isLoading && <TaskLayout main={<TaskSkeleton />} isRailOpen={false} />
      ) : (
        <TaskBody
          task={task}
          sprint={view.sprint}
          projectId={view.projectId ?? ''}
          currentUserId={view.currentUserId}
          isReadOnly={view.isReadOnly}
          onChangeStatus={view.actions.changeStatus}
          linkHref={view.linkHref}
          tests={view.tests.progress}
          chat={chat}
          isRailOpen={isRailOpen}
          tabs={
            <TaskTabs
              task={task}
              focus={view.focus}
              onFocusChange={view.setFocus}
              currentUserId={view.currentUserId}
              isReadOnly={view.isReadOnly}
              qa={view.tests}
              selectedCaseId={view.panel.caseId}
              onSelectCase={view.panel.openCase}
            />
          }
        />
      )}
      {task && (
        <TaskCaseDrawer
          taskId={task.id}
          caseId={view.panel.caseId}
          onSelectCase={view.panel.openCase}
          onClose={view.panel.close}
        />
      )}
      {view.actions.doneDialog}
    </>
  )
}
