import { Rocket } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { SettingsCard } from '@blacksmith/ui-kit'
import { Checklist } from '../../checklist'
import type { EnvironmentOverviewModel } from '../hooks/use-environment-overview'
import { DeployEnvironmentButton } from './deploy-environment-button'

/** Before its first deploy: what it still needs, each met or not, and deploying it once it can. */
export function FirstDeployCard({ page }: { page: EnvironmentOverviewModel }) {
  return (
    <SettingsCard
      icon={<Rocket size={16} aria-hidden />}
      title="Before its first deploy"
      description={page.refusal || `What ${page.name} needs before it deploys and serves.`}
      action={page.canDeploy ? <DeployEnvironmentButton deploying={page.deploying} /> : undefined}
    >
      <Box px="lg" pb="lg">
        <Checklist checks={page.checks} />
      </Box>
    </SettingsCard>
  )
}
