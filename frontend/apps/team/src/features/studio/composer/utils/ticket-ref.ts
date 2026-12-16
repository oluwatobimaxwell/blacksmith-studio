import type { Task } from '@blacksmith/api'

/** A ticket picked in the composer to hand to the chat with the next message. */
export interface TicketRef {
  key: string
  id: string
  code: string
  title: string
}

/** A ticket from the project's list, as the composer keeps it. */
export function ticketRefOf(task: Pick<Task, 'id' | 'code' | 'title'>): TicketRef {
  return { key: task.id, id: task.id, code: task.code ?? '', title: task.title }
}
