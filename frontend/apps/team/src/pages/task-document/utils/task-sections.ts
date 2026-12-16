export type TaskSectionId = 'description' | 'links'

export interface TaskSection {
  id: TaskSectionId
  title: string
  description: string
}

/** The task's sections, in the order the page shows them. Its title is the page's title, and who it is for, the
 *  kind of work and its priority are properties under it, above them. */
export const TASK_SECTIONS: Record<TaskSectionId, TaskSection> = {
  description: {
    id: 'description',
    title: 'Description',
    description: 'What to do, and what is true when it is done.',
  },
  links: {
    id: 'links',
    title: 'Waits on',
    description: 'The tasks on this sprint that have to be done before this one can start.',
  },
}
