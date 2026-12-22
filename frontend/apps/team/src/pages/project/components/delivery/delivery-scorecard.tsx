import { DeliveryPanel } from '@blacksmith/common/infrastructures'
import { FoldingGroup, FoldingGroupEmpty, FoldingGroupLink } from '@blacksmith/common/folding-group'
import type { ProductionDeploys } from '../../utils'

interface Props {
  production: ProductionDeploys | null
  infrastructuresHref: string
}

/** How the project reached its users over the window: production's four deploy figures, each with where it stands
 *  against the bands teams measure themselves by, as every environment's page shows them. */
export function DeliveryScorecard({ production, infrastructuresHref }: Props) {
  const link = <FoldingGroupLink to={infrastructuresHref}>Infrastructures</FoldingGroupLink>
  if (!production) {
    return (
      <FoldingGroup label="Production deploys" isOnPage action={link}>
        <FoldingGroupEmpty>No production environment yet. Add one under Infrastructures.</FoldingGroupEmpty>
      </FoldingGroup>
    )
  }
  return <DeliveryPanel metrics={production.metrics} label={`${production.environment} deploys`} action={link} />
}
