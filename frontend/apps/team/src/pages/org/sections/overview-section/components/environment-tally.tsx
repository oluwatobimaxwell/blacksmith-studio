import { StandingDot } from '@/shared/components/standing-dot'
import { TallyList } from '@/shared/components/tally-list'
import {
  ENVIRONMENT_STANDING_LOOK,
  ENVIRONMENT_STANDINGS,
  type EnvironmentStanding,
} from '@/shared/utils/environment-standing'

/** The environments by how they stand, worst first, each with its dot and count. */
export function EnvironmentTally({ counts }: { counts: Record<EnvironmentStanding, number> }) {
  return (
    <TallyList
      empty="None yet"
      items={ENVIRONMENT_STANDINGS.filter((standing) => counts[standing] > 0).map((standing) => ({
        key: standing,
        label: ENVIRONMENT_STANDING_LOOK[standing].label,
        count: counts[standing],
        mark: <StandingDot dot={ENVIRONMENT_STANDING_LOOK[standing].dot} />,
      }))}
    />
  )
}
