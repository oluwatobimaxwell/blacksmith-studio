import { Link as RouterLink } from 'react-router-dom'
import { Rocket } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Link } from '@blacksmith/ui-kit'
import { DashboardCard } from '@/shared/components/dashboard-card'
import type { ProductionDeploys } from '../../utils'
import { ScorecardRow } from '@blacksmith/common/environments'

interface Props {
  production: ProductionDeploys | null
  infrastructuresHref: string
}

/** How the project reached its users over the window: production's four deploy figures, each with where it stands
 *  against the bands teams measure themselves by. */
export function DeliveryScorecard({ production, infrastructuresHref }: Props) {
  return (
    <DashboardCard
      title={production ? `${production.environment} deploys` : 'Production deploys'}
      icon={<Rocket size={13} strokeWidth={1.75} />}
      empty={production ? undefined : 'No production environment yet. Add one under Infrastructures.'}
      action={
        <Link as={RouterLink} to={infrastructuresHref} fontSize="12px" color="ink.muted">
          Infrastructures
        </Link>
      }
    >
      <Box as="ul" listStyleType="none">
        {production?.metrics.map((metric) => (
          <ScorecardRow key={metric.key} metric={metric} />
        ))}
      </Box>
    </DashboardCard>
  )
}
