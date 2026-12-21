import { useContext } from 'react'
import { StudioShellContext } from '../studio-shell-context'

/** The shell around the page: the studio's chat, the person's chats and the sidebar. Only inside a project. */
export function useStudioShell() {
  const shell = useContext(StudioShellContext)
  if (!shell) throw new Error('useStudioShell is used outside the studio shell')
  return shell
}
