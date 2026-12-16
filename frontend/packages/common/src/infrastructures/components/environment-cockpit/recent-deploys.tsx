import { History } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { SettingsCard, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '../../../utils/format-relative-time'
import { HistoryRow } from '../../../environments/tabs/deployments/components/history-row'
import type { EnvironmentOverviewModel } from '../../hooks/use-environment-overview'

/** How many of its newest deploys the overview lists; the rest are on its Deployments page. */
const SHOWN = 6

/** Its newest deploys down a timeline, how each ended, what it deployed and how long ago, each opening to its log. */
export function RecentDeploys({ page }: { page: EnvironmentOverviewModel }) {
  const recent = page.deployments.slice(0, SHOWN)
  return (
    <SettingsCard flush icon={<History size={16} aria-hidden />} title="Recent deploys">
      {recent.length === 0 ? (
        <Text px="lg" pb="lg" fontSize="13px" color="ink.muted">
          Nothing has been deployed here yet.
        </Text>
      ) : (
        <Box borderTop="1px solid" borderColor="border.subtle">
          {recent.map((deployment) => (
            <HistoryRow
              key={deployment.id}
              deployment={deployment}
              href={page.deploymentHref(deployment.id)}
              isLive={page.liveIds.includes(deployment.id)}
              time={formatRelativeTime(deployment.created_at)}
            />
          ))}
        </Box>
      )}
    </SettingsCard>
  )
}
