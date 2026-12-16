import { CodebaseFileView } from '@blacksmith/common/codebase-explorer'
import { CodebaseWelcome } from './codebase-welcome'

interface CodebaseFileProps {
  projectId: string
  path: string | null
  repoFullName: string | null | undefined
  onOpenFile: (path: string) => void
  /** Put the viewer away and go back to the starting screen. */
  onClose: () => void
  onOpenSetup: () => void
}

/** The file, or the starting screen while none is open. */
export function CodebaseFile({ projectId, path, repoFullName, onOpenFile, onClose, onOpenSetup }: CodebaseFileProps) {
  if (!path) {
    return (
      <CodebaseWelcome
        projectId={projectId}
        repoFullName={repoFullName}
        onOpenFile={onOpenFile}
        onOpenSetup={onOpenSetup}
      />
    )
  }
  return <CodebaseFileView source={{ projectId }} path={path} repoFullName={repoFullName} onClose={onClose} />
}
