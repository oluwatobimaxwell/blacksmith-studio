import { TaskStatusEnum, type TaskLink } from '@blacksmith/api'

const FINISHED: TaskLink['status'][] = [TaskStatusEnum.DONE, TaskStatusEnum.CANCELLED]

/** The linked tasks still to finish: the ones a task is really waiting on. */
export function openLinks(links: TaskLink[]): TaskLink[] {
  return links.filter((link) => !FINISHED.includes(link.status))
}
