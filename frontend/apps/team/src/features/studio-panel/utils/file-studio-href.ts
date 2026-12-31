import { Path } from '@/router/paths'
import type { BuildPathApi } from '@/shared/hooks/use-build-path'

/** The address's file the studio opens on its Code tab, once; apart from `file`, part of how a chat was left. */
export const OPEN_FILE_PARAM = 'open'

/** Where a file opens among the project's code: the studio's Code tab, on the chat the person was last in. */
export function fileStudioHref(p: BuildPathApi, path: string): string {
  return `${p.build(Path.ProjectStudio)}?${new URLSearchParams({ [OPEN_FILE_PARAM]: path })}`
}
