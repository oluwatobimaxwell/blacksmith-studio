import type { Studio } from './studio'
import { useStudioValue } from './use-studio-value'

/** The screen's line to Studio, with its typed calls and hooks: `useStudio().useGetTickets({ status: 'todo' })`. */
export function useStudio<State = unknown>(): Studio<State> {
  return useStudioValue().studio as Studio<State>
}
