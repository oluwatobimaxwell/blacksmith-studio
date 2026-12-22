import { useToken } from '@chakra-ui/react'
import { PieChart } from '@blacksmith/ui-kit'
import type { ReviewOutcomes } from '@blacksmith/api'
import { FoldingGroup, FoldingGroupEmpty } from '@blacksmith/common/folding-group'
import { reviewSlices } from '../../utils'

/** How the window's reviews ended: approved, sent back for changes, or still open. */
export function ReviewCard({ outcomes }: { outcomes: ReviewOutcomes }) {
  const slices = reviewSlices(outcomes)
  const colors = useToken(
    'colors',
    slices.map((slice) => slice.color),
  )
  return (
    <FoldingGroup label="Review outcomes" isOnPage>
      {slices.length === 0 ? (
        <FoldingGroupEmpty>No reviews in this window yet.</FoldingGroupEmpty>
      ) : (
        <PieChart
          height={220}
          slices={slices.map((slice, index) => ({ label: slice.label, value: slice.value, color: colors[index] }))}
        />
      )}
    </FoldingGroup>
  )
}
