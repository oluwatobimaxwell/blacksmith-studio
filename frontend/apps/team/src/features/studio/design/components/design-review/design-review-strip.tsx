import { MonitorSmartphone } from 'lucide-react'
import type { ChatTarget } from '@/api/hooks/chat'
import { ReviewNotesStrip } from '../../../review/components/review-notes-strip'
import { useDesignReviewStrip } from '../../hooks/use-design-review-strip'

/** On the pull request: how the change looks, as one line opening the design notes. */
export function DesignReviewStrip({ target }: { target: ChatTarget }) {
  const strip = useDesignReviewStrip(target)
  if (!strip.isShown) return null
  return (
    <ReviewNotesStrip
      icon={<MonitorSmartphone size={13} aria-hidden />}
      title="Design review"
      tally={strip.tally}
      verdict={strip.verdict}
      onOpen={strip.open}
    />
  )
}
