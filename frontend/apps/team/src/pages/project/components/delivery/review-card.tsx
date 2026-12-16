import { GitPullRequest } from 'lucide-react'
import { useToken } from '@chakra-ui/react'
import { PieChart } from '@blacksmith/ui-kit'
import type { ReviewOutcomes } from '@blacksmith/api'
import { DashboardCard } from '@/shared/components/dashboard-card'
import { reviewSlices } from '../../utils'

/** How the window's reviews ended: approved, sent back for changes, or still open. */
export function ReviewCard({ outcomes }: { outcomes: ReviewOutcomes }) {
  const slices = reviewSlices(outcomes)
  const colors = useToken(
    'colors',
    slices.map((slice) => slice.color),
  )
  return (
    <DashboardCard
      title="Review outcomes"
      icon={<GitPullRequest size={13} strokeWidth={1.75} />}
      empty={slices.length === 0 ? 'No reviews in this window yet.' : undefined}
    >
      <PieChart
        height={220}
        slices={slices.map((slice, index) => ({ label: slice.label, value: slice.value, color: colors[index] }))}
      />
    </DashboardCard>
  )
}
