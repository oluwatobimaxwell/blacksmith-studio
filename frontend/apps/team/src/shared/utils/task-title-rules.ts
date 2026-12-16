/** A task has to have a title. */
export const TASK_TITLE_RULES = {
  validate: (title: string) => !!title.trim() || 'Give the task a title.',
}
