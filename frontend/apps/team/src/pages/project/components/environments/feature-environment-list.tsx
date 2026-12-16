import { GitBranch } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Badge } from '@blacksmith/ui-kit'
import { DashboardCard } from '@/shared/components/dashboard-card'
import type { FeatureEnvironmentRow as Row } from '../../utils'
import { FeatureEnvironmentRow } from './feature-environment-row'

/** The branches each deployed to an environment of their own, the newest first. */
export function FeatureEnvironmentList({ rows }: { rows: Row[] }) {
  return (
    <DashboardCard
      title="Feature environments"
      icon={<GitBranch size={13} strokeWidth={1.75} />}
      action={rows.length > 0 ? <Badge intent="neutral">{rows.length}</Badge> : undefined}
      empty={rows.length === 0 ? 'No branch is deployed to an environment of its own.' : undefined}
    >
      <Box as="ul" listStyleType="none">
        {rows.map((row) => (
          <FeatureEnvironmentRow key={row.id} row={row} />
        ))}
      </Box>
    </DashboardCard>
  )
}
