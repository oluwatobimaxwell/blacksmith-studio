import { useChatCodeReview, useChatDesignReview, type ChatTarget } from '@/api/hooks/chat'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'
import { sortDesignNotes, unresolvedNotes } from '../../design/utils/design-note-states'
import { codeIssueOf, designIssueOf, issueRowOf, notYetAdded } from '../utils/review-issue'

interface Args {
  target: ChatTarget
  /** The notes already waiting with the next message. */
  added: readonly { id: string }[]
  addCodeNotes: (noteIds: readonly string[]) => void
  addDesignNotes: (noteIds: readonly string[]) => void
}

/** The review notes not yet resolved, on the code and the design, to add to the next message one by one or all at
 *  once, and the Reviews tab they are all in. */
export function useReviewIssues({ target, added: waiting, addCodeNotes, addDesignNotes }: Args) {
  const added = new Set(waiting.map((note) => note.id))
  const code = unresolvedNotes(useChatCodeReview(target).notes)
  const design = unresolvedNotes(sortDesignNotes(useChatDesignReview(target).state?.notes ?? []))
  return {
    count: code.length + design.length,
    code: code.map(codeIssueOf).map(issueRowOf(added, addCodeNotes)),
    design: design.map(designIssueOf).map(issueRowOf(added, addDesignNotes)),
    /** Every one not added yet, added; none when all are. */
    addAll:
      notYetAdded(
        [...code, ...design].map((note) => note.id),
        added,
      ).length > 0
        ? () => {
            addCodeNotes(
              notYetAdded(
                code.map((note) => note.id),
                added,
              ),
            )
            addDesignNotes(
              notYetAdded(
                design.map((note) => note.id),
                added,
              ),
            )
          }
        : null,
    openReviews: useOpenStudioTab(target, 'review'),
  }
}

export type ReviewIssues = ReturnType<typeof useReviewIssues>
export type ReviewIssueRow = ReviewIssues['code'][number]
