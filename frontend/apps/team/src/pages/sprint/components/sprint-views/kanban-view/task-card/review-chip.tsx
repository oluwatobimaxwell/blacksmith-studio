import { AlertTriangle, Clock, CircleSlash, ShieldCheck, XCircle } from 'lucide-react'
import { Flex, Text, Tooltip, useLayerStyle } from '@blacksmith/ui-kit'
import { LatestReviewResultEnum, type Task } from '@blacksmith/api'
import { REVIEW_RESULT_META } from '@/shared/utils'

interface ReviewChipProps {
  result: Task['latest_review_result']
}

const ICONS: Record<LatestReviewResultEnum, typeof ShieldCheck> = {
  approved: ShieldCheck,
  changes_requested: XCircle,
  incomplete: AlertTriangle,
  pending: Clock,
  cancelled: CircleSlash,
}

/** Board cards are tight, so the two long labels are shortened here.
 *  The meanings live in `REVIEW_RESULT_META` and are shared with the
 *  ticket; only the wording that would not fit is overridden. */
const SHORT_LABELS: Partial<Record<LatestReviewResultEnum, string>> = {
  changes_requested: 'Changes',
}

/**
 * Compact reviewer verdict chip surfaced next to the PR marker.
 *
 * `null` → no review has posted yet; render nothing (the task is
 * either pre-review or has no PR to review).
 *
 * `incomplete` gets its own branch and its own tone on purpose. It is
 * the state where the reviewer fell over, and it used to be recorded
 * as `approved` — an apprentice saw a green tick under a comment that
 * said Lars hadn't got through the PR. It must never read as either a
 * pass (green) or as still-working (the clock): nothing was reviewed,
 * and there is an action for the apprentice to take.
 */
export function ReviewChip({ result }: ReviewChipProps) {
  const chipStyle = useLayerStyle('boardChip')
  if (!result) return null

  const meta = REVIEW_RESULT_META[result]
  if (!meta) return null
  const Icon = ICONS[result]

  return (
    <Tooltip label={meta.meaning} placement="top" openDelay={200}>
      <Flex align="center" gap="sm" color={meta.tone} cursor="help" data-tone={meta.tone} sx={chipStyle}>
        <Icon size={11} aria-hidden />
        {/* The tone goes on the `Text` as well as the wrapper. The kit's
         * `Text` sets its own colour, so a colour on the parent reaches
         * the icon (via `currentColor`) but not the label — which left
         * every one of these chips with a coloured icon and a plain
         * white word. */}
        <Text as="span" color={meta.tone} fontWeight={meta.isActionable ? 600 : 500}>
          {SHORT_LABELS[result] ?? meta.label}
        </Text>
      </Flex>
    </Tooltip>
  )
}
