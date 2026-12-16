import type { ReactNode } from 'react'
import { FileLabel } from '@blacksmith/common/codebase-explorer'
import { CodeViewerHeader } from '@blacksmith/ui-kit'

/** The viewer's header over a file being edited or compared: which file, where it stands, and its controls. */
export function FilePanelHeader({ path, status, children }: { path: string; status?: ReactNode; children: ReactNode }) {
  return (
    <CodeViewerHeader
      label={
        <>
          <FileLabel path={path} />
          {status}
        </>
      }
    >
      {children}
    </CodeViewerHeader>
  )
}
