import { useCallback, type ComponentProps } from 'react'
import type { CodebaseFileView } from '@blacksmith/common/codebase-explorer'
import { useCodeCommentsContext } from '../components/code-comments/code-comments-context'
import { LineCommentCard } from '../components/code-comments/line-comment-card'
import { useCodeReviewContext } from '../../review/components/code-review/code-review-context'

type LineWidget = NonNullable<ComponentProps<typeof CodebaseFileView>['lineWidget']>

/** What a range of lines picked in a repository file opens under them: a comment on the change, to the review and the
 *  chat. Kept the same while the file is, so the viewer is not redrawn for it; none outside a review or for an app's
 *  file. */
export function useCodeLineWidget(file: string, isRepoFile: boolean) {
  const comments = useCodeCommentsContext()
  const review = useCodeReviewContext()
  const widget = useCallback<LineWidget>(
    (range, close) =>
      review && <LineCommentCard pick={{ path: file, side: 'new', ...range }} review={review} chat={comments} onClose={close} />,
    [file, review, comments],
  )
  return review && isRepoFile ? widget : undefined
}
