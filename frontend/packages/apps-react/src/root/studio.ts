import type { StudioScreen } from '@blacksmith/apps-sdk/screen'
import type { StudioHooks } from '../hooks/studio-hooks-types'

/** What `useStudio()` gives: the screen's line to Studio (its typed calls, its own backend, tools, chat messages and
 *  saved view) with a React Query hook for each call. */
export type Studio<State = unknown> = StudioScreen<State> & StudioHooks
