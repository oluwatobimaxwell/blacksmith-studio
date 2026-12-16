import { TaskStatusEnum, type Task } from '@blacksmith/api'

/** Whether a ticket asks for a teammate under its next step: the project lets teammates take work, nobody is on this
 *  one, it is still open, and its sprint is not archived. */
export function promptsTeammate(
  task: Pick<Task, 'assignee_agent_slug' | 'status'>,
  allowsAiTeammates: boolean,
  isReadOnly: boolean,
): boolean {
  const isClosed = task.status === TaskStatusEnum.DONE || task.status === TaskStatusEnum.CANCELLED
  return allowsAiTeammates && !isReadOnly && !task.assignee_agent_slug && !isClosed
}
