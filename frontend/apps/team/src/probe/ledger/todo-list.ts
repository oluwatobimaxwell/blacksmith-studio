import type { TodoStatus } from '@blacksmith/common'
import type { StepSpec } from './ticket-chat'

/** The agent's task list as a `todo` step writes it: each task's words, where it stands, and what it is while under
 *  way. */
export function todo(tasks: [subject: string, status: TodoStatus, activeForm?: string][]): StepSpec {
  const list = tasks.map(([subject, status, activeForm = ''], index) => ({
    id: String(index + 1),
    subject,
    active_form: activeForm,
    status,
  }))
  return { kind: 'todo', line: JSON.stringify({ tasks: list }) }
}
