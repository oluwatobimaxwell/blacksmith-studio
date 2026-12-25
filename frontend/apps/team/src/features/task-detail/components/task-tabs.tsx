import { useEffect, useRef } from 'react'
import { Activity, ListChecks, MessageSquare, Shapes } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, UnderlineTabs, type UnderlineTab } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useCanvasAttachments } from '@/api/hooks/ai'
import { useFlowLifecycle } from '@/api/hooks/flow'
import { useLiveTaskActivity } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { CommentSystem, type CommentSystemHandle } from '@blacksmith/common'
import { useComments } from '@blacksmith/common'
import { ReviewCommentChip } from '@/shared/components/review-drawer'
import { QaChecklistFrame, type TaskQaChecklist } from '@/shared/components/qa-checklist'
import { taskTarget } from '@/api/hooks/chat'
import type { TaskFocus } from '../hooks/use-task-page-state'
import { ActivityFeed } from './activity'
import { LifecycleList } from './lifecycle'
import { TabLabel } from '@/shared/components/tab-label'
import { TaskViews } from './task-views'
import { shownTaskTabs, taskTabKey, type TaskTabKey } from '../utils'

interface TaskTabsProps {
  task: Task
  focus: TaskFocus
  onFocusChange: (next: TaskFocus) => void
  currentUserId: number | null
  isReadOnly: boolean
  qa: TaskQaChecklist
  selectedCaseId: string | null
  onSelectCase: (caseId: string) => void
}

/**
 * The thread, the audit trail, the views drawn for this task and its
 * test cases, behind one switcher.
 *
 * Reviews are not a tab. They were, and it was a list somebody had to
 * think to open: the reviewer announces every pass in the thread, so
 * the comment saying "I've left some notes" is where a reader already
 * is when they want the notes. `ReviewCommentChip` puts the way in
 * there instead, and a tab that duplicated it was one more place to
 * look for the same thing.
 *
 * Underlined tabs, the same strip the studio's panel uses, so the ticket
 * and its studio read alike. Tests sit second: after the thread, they are
 * what someone opening the ticket acts on.
 *
 * Every panel stays mounted and the others are hidden. Switching to Activity and
 * back used to be free; unmounting the thread to save a render would
 * throw away a half-typed comment.
 */
export function TaskTabs({
  task,
  focus,
  onFocusChange,
  currentUserId,
  isReadOnly,
  qa,
  selectedCaseId,
  onSelectCase,
}: TaskTabsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const commentsRef = useRef<CommentSystemHandle | null>(null)
  const { projectId, project } = useCurrentProject()
  const isFlow = project?.is_flow === true

  // Pre-fetch counts so the segments can show them without waiting
  // for their view to be opened.
  const lifecycle = useFlowLifecycle(projectId, task.id, isFlow)
  const activityQuery = useLiveTaskActivity({ projectId, taskId: task.id })
  const viewsQuery = useCanvasAttachments({ taskId: task.id })
  const commentsQuery = useComments({
    subjectType: 'task',
    subjectId: task.id,
  })
  const shown = shownTaskTabs({
    isFlow,
    status: task.status,
    tests: qa.progress.total,
    views: viewsQuery.data?.count ?? 0,
  })
  const activeKey = taskTabKey(focus, shown)
  // On Flow, what each stage did shows in the activity, above what people did.
  const stageRuns = isFlow ? lifecycle.runs : []

  useEffect(() => {
    if (focus && focus !== 'description') {
      containerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }, [focus])

  const allTabs: UnderlineTab<TaskTabKey>[] = [
    {
      value: 'comments',
      label: <TabLabel label="Comments" count={commentsQuery.data?.count ?? 0} />,
      icon: <MessageSquare size={14} aria-hidden />,
      ariaLabel: 'Comments',
    },
    {
      value: 'tests',
      label: <TabLabel label="Tests" count={qa.progress.total} />,
      icon: <ListChecks size={14} aria-hidden />,
      ariaLabel: 'Tests',
    },
    {
      value: 'activity',
      label: <TabLabel label="Activity" count={(activityQuery.data?.count ?? 0) + stageRuns.length} />,
      icon: <Activity size={14} aria-hidden />,
      ariaLabel: 'Activity',
    },
    {
      value: 'views',
      label: <TabLabel label="Views" count={viewsQuery.data?.count ?? 0} />,
      icon: <Shapes size={14} aria-hidden />,
      ariaLabel: 'Views',
    },
  ]
  const tabs = allTabs.filter((tab) => shown.includes(tab.value))

  return (
    <Flex direction="column" gap="lg" ref={containerRef}>
      <Box h="40px" borderBottomWidth="1px" borderColor="border.subtle">
        <UnderlineTabs tabs={tabs} value={activeKey} onChange={onFocusChange} ariaLabel="Discussion and activity" />
      </Box>

      <Box role="tabpanel" aria-label="Comments" display={activeKey === 'comments' ? 'block' : 'none'}>
        <CommentSystem
          ref={commentsRef}
          subjectType="task"
          subjectId={task.id}
          currentUserId={currentUserId}
          isReadOnly={isReadOnly}
          renderAuthorAccessory={(comment) => <ReviewCommentChip comment={comment} taskId={task.id} />}
        />
      </Box>

      <Flex
        role="tabpanel"
        aria-label="Activity"
        direction="column"
        gap="lg"
        display={activeKey === 'activity' ? 'flex' : 'none'}
      >
        {stageRuns.length > 0 && <LifecycleList runs={stageRuns} isLoading={false} />}
        <ActivityFeed taskId={task.id} />
      </Flex>

      <Box role="tabpanel" aria-label="Views" display={activeKey === 'views' ? 'block' : 'none'}>
        <TaskViews taskId={task.id} isReadOnly={isReadOnly} />
      </Box>

      <Box role="tabpanel" aria-label="Tests" display={activeKey === 'tests' ? 'block' : 'none'}>
        <QaChecklistFrame
          target={taskTarget(task.id)}
          qa={qa}
          selectedCaseId={selectedCaseId}
          onSelectCase={onSelectCase}
        />
      </Box>
    </Flex>
  )
}
