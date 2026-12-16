import { useChatQaCase, type ChatTarget } from '@/api/hooks/chat'
import { QaCaseDetail, QaCaseGone, QaCaseSkeleton } from '@/shared/components/qa-checklist'

/** A test case picked in the conversation, read on its own. */
export function StudioQaCaseDetail({ target, caseId }: { target: ChatTarget; caseId: string }) {
  const { qaCase, isMissing } = useChatQaCase(target, caseId)
  if (qaCase) return <QaCaseDetail target={target} qaCase={qaCase} />
  return isMissing ? <QaCaseGone /> : <QaCaseSkeleton />
}
