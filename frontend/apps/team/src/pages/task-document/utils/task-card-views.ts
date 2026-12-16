import { writingCardViews } from '@blacksmith/common/document-editor'
import type { TaskWrite } from './task-write'
import { TASK_WRITE_TOOLS } from './task-write-tools'
import { taskWriteLine } from './task-write-line'

/** The cards the agent's writing leaves in the chat, by tool. */
export const TASK_CARD_VIEWS = writingCardViews<TaskWrite>(TASK_WRITE_TOOLS, taskWriteLine, 'Put it in the task')
