import type { HostContext } from '@blacksmith/apps-sdk/screen'
import { useStudioValue } from './use-studio-value'

/** Where the screen is open now: its project, chat, theme and the rest, kept up to date. */
export function useStudioContext(): HostContext {
  return useStudioValue().context
}
