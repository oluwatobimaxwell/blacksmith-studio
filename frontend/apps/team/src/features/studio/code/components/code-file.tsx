import { CodebaseFileView, type CodebaseSource } from '@blacksmith/common/codebase-explorer'
import type { ComponentProps } from 'react'
import type { FileEditing } from '../hooks/use-file-editing'
import { useFileViewActions } from '../hooks/use-file-view-actions'
import { FileConflict } from './file-conflict'
import { FileEditor } from './file-editor'

interface Props {
  path: string
  source: CodebaseSource
  editing: FileEditing
  markedLines?: ReadonlySet<number>
  focusLine?: number
  onClose: () => void
  /** Where on GitHub it is, for a file of the repository. */
  repoFullName?: string
  githubRef?: string
  /** What a picked range of lines opens under them, such as a comment. */
  lineWidget?: ComponentProps<typeof CodebaseFileView>['lineWidget']
}

/** A file open in a code view: read, or in the editor while it is edited, or the clash when it changed underneath. Edit,
 *  or a double-click on the code, opens the editor while the machine runs. */
export function CodeFile({
  path,
  source,
  editing,
  markedLines,
  focusLine,
  onClose,
  repoFullName,
  githubRef,
  lineWidget,
}: Props) {
  const view = useFileViewActions(editing)
  if (editing.draft && editing.conflict)
    return <FileConflict path={path} draft={editing.draft} conflict={editing.conflict} editing={editing} />
  if (editing.draft)
    return (
      <FileEditor path={path} draft={editing.draft} editing={editing} markedLines={markedLines} focusLine={focusLine} />
    )
  return (
    <CodebaseFileView
      source={source}
      path={path}
      repoFullName={repoFullName}
      githubRef={githubRef}
      markedLines={markedLines}
      focusLine={focusLine}
      actions={view.actions}
      onCodeDoubleClick={view.onCodeDoubleClick}
      lineWidget={lineWidget}
      onClose={onClose}
    />
  )
}
