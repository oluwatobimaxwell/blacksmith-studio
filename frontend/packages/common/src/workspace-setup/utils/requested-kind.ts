import type { WorkspaceKind, WorkspaceKindOption } from '../../workspace-app/types'

/** `?kind=` on the setup page: the website's "set up your school" links say which kind they mean. */
export const WORKSPACE_KIND_PARAM = 'kind'

/** Where both apps serve setup, so one app can send a kind to the other's. */
export const WORKSPACE_SETUP_PATH = '/welcome'

/** The kind a link asked for, if it names one setup offers. */
export function requestedKind(value: string | null, kinds: WorkspaceKindOption[]): WorkspaceKind | undefined {
  return kinds.find((option) => option.kind === value)?.kind
}
