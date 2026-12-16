import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { ViewTabs } from '@/shared/components/view-tabs'
import type { StudioBranch } from '../../utils/studio-branch'
import { DesignNotesPanel } from '../../design/components/design-notes/design-notes-panel'
import { useReviewKind } from '../hooks/use-review-kind'
import { REVIEW_KINDS } from '../utils/review-kinds'
import { CodeReviewPanel } from './code-review/code-review-panel'

/** The Reviews tab: the comments on the code's lines, or the notes on how the preview looks, one at a time, tabs
 *  between them running the width of each one's top, with where it stands at their end. */
export function ReviewsView({ work }: { work: StudioBranch }) {
  const { kind, setKind } = useReviewKind(work.target)
  const switcher = (end: ReactNode) => (
    <ViewTabs ariaLabel="Reviews on" tabs={REVIEW_KINDS} value={kind} onChange={setKind} end={end} isBar />
  )
  return (
    <Flex direction="column" flex={1} minH={0}>
      {kind === 'code' ? (
        <CodeReviewPanel work={work} switcher={switcher} />
      ) : (
        <DesignNotesPanel target={work.target} switcher={switcher} />
      )}
    </Flex>
  )
}
