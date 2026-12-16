import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import type { Sprint, Task, TaskLink, TaskStatusEnum } from '@blacksmith/api'
import { useIsTaskSplit } from '../hooks/use-is-task-split'
import { useTaskProgress } from '../hooks/use-task-progress'
import { developmentSteps } from '../utils'
import type { TaskChat } from '../utils/task-chat'
import { FoldSection } from './fold-section'
import { TaskDetails } from './task-details'
import { TaskDevelopment } from './task-development'
import { TaskLayout } from './task-layout'
import { TaskStatusBand } from './task-status-band'
import { AgentHandOff } from './agent-hand-off'
import { TaskWork } from './task-work'

interface Props {
  task: Task
  sprint: Sprint | undefined
  projectId: string
  currentUserId: number | null
  isReadOnly: boolean
  onChangeStatus: (status: TaskStatusEnum) => void
  linkHref: (link: TaskLink) => string
  /** The discussion, under the brief. */
  tabs: ReactNode
  /** Shown beside another chat: the next step puts the ticket in that one, rather than opening its own studio. */
  chat?: TaskChat
}

/** A loaded ticket: the work beside its facts, or with them folded under its status on a narrow screen, with what is
 *  happening on it read once for the band and the rows. */
export function TaskBody({
  task,
  sprint,
  projectId,
  currentUserId,
  isReadOnly,
  onChangeStatus,
  linkHref,
  tabs,
  chat,
}: Props) {
  const progress = useTaskProgress({ task, projectId, isReadOnly, onChangeStatus, chat })
  const isSplit = useIsTaskSplit()
  const details = (
    <TaskDetails
      task={task}
      sprint={sprint}
      projectId={projectId}
      currentUserId={currentUserId}
      isReadOnly={isReadOnly}
      onChangeStatus={onChangeStatus}
      linkHref={linkHref}
      development={<TaskDevelopment steps={developmentSteps(progress.steps)} menus={progress.menus} />}
    />
  )
  return (
    <>
      <TaskLayout
        main={
          <TaskWork
            task={task}
            status={
              progress.nextStep && (
                <TaskStatusBand
                  step={progress.nextStep}
                  speaker={progress.speaker}
                  onRun={progress.run}
                  footer={progress.promptsTeammate && <AgentHandOff task={task} onAssigned={progress.openStudio} />}
                />
              )
            }
            details={
              !isSplit && (
                <FoldSection title="Details">
                  <Box pb="lg">{details}</Box>
                </FoldSection>
              )
            }
            tabs={tabs}
          />
        }
        rail={isSplit ? details : undefined}
      />
      {progress.dialogs}
    </>
  )
}
