import { useMemo } from 'react'
import type { TaskPrFile } from '@blacksmith/api'
import { addedLines } from '@blacksmith/common'
import { chatOwnerId } from '@/api/hooks/chat'
import { useCurrentProject } from '@/shared/hooks'
import type { StudioBranch } from '../../utils/studio-branch'
import { useOpenCodeFile } from './use-open-code-file'
import { useStudioCode } from './use-studio-code'

/** The code on a ticket's or a chat's branch: the files its change touches, with what it did to each, for the tree; the file
 *  open, kept with the chat's view with the line a search opened it at, and the lines the change added or rewrote in it; and
 *  where on GitHub the branch is. */
export function useCodeView(work: StudioBranch) {
  const { project } = useCurrentProject()
  const code = useStudioCode(work)
  const { file, focusLine, openFile, closeFile } = useOpenCodeFile(chatOwnerId(work.target))
  const changes = useMemo(
    () =>
      new Map<string, TaskPrFile>(
        code.files.filter((each) => each.status !== 'removed').map((each) => [each.path, each]),
      ),
    [code.files],
  )
  const markedLines = useMemo(() => addedLines(file ? changes.get(file)?.patch : null), [file, changes])
  const firstChanged = changes.keys().next().value
  return {
    changes,
    /** Opens the first file the change touches, to start reading from; none before there is a change. */
    openFirstChanged: firstChanged ? () => openFile(firstChanged) : undefined,
    file,
    markedLines,
    focusLine,
    openFile,
    closeFile,
    repoFullName: project?.repo_full_name,
    /** The branch once it has one; the default branch before. */
    ref: work.branch || undefined,
  }
}
