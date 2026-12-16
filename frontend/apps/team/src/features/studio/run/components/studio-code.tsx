import { useState } from 'react'
import { FileCode2 } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { EmptyState, SegmentedControl, Skeleton, Text } from '@blacksmith/ui-kit'
import { ChangeSummary, type DiffMode } from '@blacksmith/common'
import { useStudioCode } from '../../code/hooks/use-studio-code'
import { useCodeCommentsContext } from '../../code/components/code-comments/code-comments-context'
import { useCodeReviewContext } from '../../review/components/code-review/code-review-context'
import { ReviewedDiffFile } from './reviewed-diff-file'
import { filesAt } from '../utils/files-at'
import { type StudioBranch } from '../../utils/studio-branch'
import type { CodeComments } from '../../code/hooks/use-code-comments'
import type { CodeReview } from '../../review/hooks/use-code-review'
import type { ViewedFiles } from '../../review/hooks/use-viewed-files'
import { pageLabel } from '../../screen/utils/studio-pages'

interface Props {
  work: StudioBranch
  /** One file's diff alone; every file's when left out. */
  onlyPath?: string | null
  /** One turn's push on its own; the whole branch when left out. */
  push?: string | null
  /** Which files have been read, for each diff's "Viewed" tick. */
  viewed?: ViewedFiles
}

/** A large change opens this many files; the rest open when asked for. */
const OPEN_FILES = 6

const MODES = [
  { value: 'unified' as const, label: 'Unified' },
  { value: 'split' as const, label: 'Split' },
]

/** The change itself: the branch's files and their diffs, whose lines can be commented on as in a GitHub review. */
export function StudioCode({ work, onlyPath, push = null, viewed }: Props) {
  const code = useStudioCode(work, push)
  const files = filesAt(code.files, onlyPath)
  const [mode, setMode] = useState<DiffMode>('unified')
  const comments = useCodeCommentsContext()
  const review = useCodeReviewContext()

  return (
    <Flex direction="column" gap="md" flex="1" minH={0}>
      <Flex align="baseline" justify="space-between" gap="md" wrap="wrap">
        <Text fontSize="14px" fontWeight={600} color="ink">
          {pageLabel('changes')}
        </Text>
        {code.files.length > 0 && (
          <Flex align="center" gap="md">
            <ChangeSummary files={code.files} />
            <SegmentedControl options={MODES} value={mode} onChange={setMode} size="xs" ariaLabel="Diff layout" />
          </Flex>
        )}
      </Flex>
      {/* A block scroller around the column: as a flex column itself,
          it squeezed every file to fit instead of scrolling past them. */}
      <Box flex="1" minH={0} overflowY="auto">
        <Flex direction="column" gap="md">
          <CodeBody {...code} files={files} mode={mode} review={review} comments={comments} viewed={viewed} />
        </Flex>
      </Box>
    </Flex>
  )
}

function CodeBody({
  hasChange,
  files,
  notes,
  isLoading,
  errorMessage,
  mode,
  review,
  comments,
  viewed,
}: ReturnType<typeof useStudioCode> & {
  mode: DiffMode
  review: CodeReview | null
  comments: CodeComments | null
  viewed?: ViewedFiles
}) {
  if (!hasChange) {
    return (
      <EmptyState
        icon={<FileCode2 size={20} aria-hidden />}
        title="No changes yet"
        description="The code shows here once the agent changes something."
      />
    )
  }
  if (isLoading) {
    return (
      <>
        <Skeleton height="120px" />
        <Skeleton height="180px" />
      </>
    )
  }
  if (errorMessage) {
    return (
      <EmptyState
        icon={<FileCode2 size={20} aria-hidden />}
        title="Couldn't load the changes"
        description={errorMessage}
      />
    )
  }
  if (files.length === 0) {
    return (
      <EmptyState
        icon={<FileCode2 size={20} aria-hidden />}
        title="Nothing changed yet"
        description="The branch has no changes against its base."
      />
    )
  }
  return files.map((file, index) => (
    <ReviewedDiffFile
      key={file.path}
      file={file}
      notes={notes}
      mode={mode}
      defaultOpen={index < OPEN_FILES}
      review={review}
      chat={comments}
      viewed={viewed}
    />
  ))
}
