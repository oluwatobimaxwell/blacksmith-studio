/** What a locked blueprint task says, on every surface. */
export const TASK_LOCK = {
  short: 'Locked',
  sentence: 'This task opens once the work before it is done.',
  title: 'This task opens once the work before it is done',
  body: 'What to deliver, the acceptance criteria and the rest of the brief open with it. Your tasks open one at a time, in order.',
} as const

/** What a locked blueprint sprint says, on every surface. */
export const SPRINT_LOCK = {
  short: 'Locked',
  title: 'This sprint opens once the sprints before it are done',
  body: 'Its brief and its tasks open with it. Sprints open one at a time, in order.',
} as const

/** What a task in the sprint the road is at the kickoff of says: it can be
 *  read now, and worked on once the kickoff is held. */
export const PREVIEW_TASK_LOCK = {
  short: 'After kickoff',
  sentence: 'This task opens once the sprint kickoff is held.',
  title: 'Work on this task opens once the sprint kickoff is held',
  body: 'Read the brief now and bring your questions to the kickoff. You can start once it is held.',
} as const

/** What the sprint the road is at the kickoff of says. */
export const PREVIEW_SPRINT_LOCK = {
  body: 'Read the tasks now and bring your questions. Work opens once the kickoff is held.',
} as const
