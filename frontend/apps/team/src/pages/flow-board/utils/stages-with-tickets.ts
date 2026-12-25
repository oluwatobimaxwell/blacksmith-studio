import type { FlowColumn } from './flow-columns'

/** The board's stages that hold a ticket, in order: what its list shows. */
export function stagesWithTickets(columns: readonly FlowColumn[]): FlowColumn[] {
  return columns.filter((column) => column.tasks.length > 0)
}
