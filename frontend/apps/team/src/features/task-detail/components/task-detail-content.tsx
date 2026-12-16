import type { Ref } from 'react'
import { Alert, HostedPanel } from '@blacksmith/ui-kit'
import type { TaskView } from '../hooks/use-task-view'
import type { TaskChat } from '../utils/task-chat'
import { TaskBody } from './task-body'
import { TaskCaseHeader } from './task-case-header'
import { TaskCasePanel } from './task-case-panel'
import { TaskLayout } from './task-layout'
import { TaskSkeleton } from './task-skeleton'
import { TaskTabs, type TaskTabsHandle } from './task-tabs'

interface Props {
  view: TaskView
  /** The discussion tabs, for the page's shortcut to the comments. */
  tabsRef?: Ref<TaskTabsHandle>
  /** Shown beside another chat: the next step puts the ticket in that one. */
  chat?: TaskChat
}

/** One ticket, whole, wherever it is opened: what is wrong loading it, its skeleton while it loads, then its work beside
 *  its facts, its discussion, the test case opened from it, and the dialog that closes it. */
export function TaskDetailContent({ view, tabsRef, chat }: Props) {
  const { task } = view
  return (
    <>
      {view.errorMessage && (
        <Alert intent="danger" m="lg">
          {view.errorMessage}
        </Alert>
      )}
      {!task ? (
        view.isLoading && <TaskLayout main={<TaskSkeleton />} />
      ) : (
        <TaskBody
          task={task}
          sprint={view.sprint}
          projectId={view.projectId ?? ''}
          currentUserId={view.currentUserId}
          isReadOnly={view.isReadOnly}
          onChangeStatus={view.actions.changeStatus}
          linkHref={view.linkHref}
          chat={chat}
          tabs={
            <TaskTabs
              ref={tabsRef}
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
      <HostedPanel
        isOpen={view.panel.caseId !== null && !!task}
        header={<TaskCaseHeader />}
        onClose={view.panel.close}
        width={{ base: '100%', md: '520px', xl: '600px' }}
        persistWidthKey="task:thread-panel-width"
        bg="surface.panel"
      >
        {view.panel.caseId && (
          <TaskCasePanel taskId={task?.id ?? ''} caseId={view.panel.caseId} onSelectCase={view.panel.openCase} />
        )}
      </HostedPanel>
      {view.actions.doneDialog}
    </>
  )
}
