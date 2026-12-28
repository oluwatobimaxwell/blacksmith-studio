import type { FlowColumn } from '../../utils'

/** The ids of every ticket on the board, sorted, as one key: the same tickets give the same key however often the
 *  columns are rebuilt. */
export function boardTaskIdsKey(columns: readonly FlowColumn[]): string {
  return columns
    .flatMap(({ tasks }) => tasks.map((task) => task.id))
    .sort()
    .join(',')
}
