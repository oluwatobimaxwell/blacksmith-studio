import { FileCode2 } from 'lucide-react'
import { EmptyState, Skeleton } from '@blacksmith/ui-kit'
import { DiffFile } from '@blacksmith/common'
import { isEmptyFile } from '../utils/is-empty-file'
import { type StudioBranch } from '../../utils/studio-branch'
import { type ToolStep } from '../../conversation/utils/timeline-types'
import { useStepFile } from '../hooks/use-step-file'
import { EmptyFile } from './empty-file'
import { FileDiff } from './file-diff'

interface Props {
  /** Whose chat, and the branch or pull request that shows a file the edit kept no copy of. */
  work: StudioBranch
  step: ToolStep
  /** Its run is still going, so the edit may not have landed yet. */
  isRunLive: boolean
}

/**
 * The file an edit step changed, as the sandbox had it the moment the edit
 * landed, so it shows while the agent is still working. A step that kept no
 * copy shows the file as the branch or the pull request has it instead.
 */
export function StepFileDiff({ work, step, isRunLive }: Props) {
  const { file, isReading } = useStepFile(work.target, step, isRunLive)

  if (isReading) return <Skeleton height="160px" borderRadius="md" />
  if (!file) return <FileDiff work={work} path={step.target?.full} />
  if (file.patch === null) {
    return (
      <EmptyState
        icon={<FileCode2 size={20} aria-hidden />}
        title="Too large to show here"
        description="This edit changed more of the file than the panel draws. It is in the whole change once pushed."
      />
    )
  }
  if (isEmptyFile(file)) return <EmptyFile />
  return <DiffFile file={file} />
}
