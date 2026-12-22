import { Flex, Skeleton } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { FoldingGroupEmpty } from '@blacksmith/common/folding-group'
import { SectionHero } from '@blacksmith/common/section-hero'
import { environmentsSummary, featureEnvironmentRows, mainEnvironments, promotionPath } from '../../utils'
import { FeatureEnvironmentList } from './feature-environment-list'
import { PromotionPath } from './promotion-path'

interface Props {
  environments: DeployTarget[]
  isLoading: boolean
  infrastructuresHref: string
}

/** Where the project runs: how its environments stand at a glance, then each along the road code takes through them,
 *  staging to production, and under them each branch deployed to an environment of its own. */
export function EnvironmentsSection({ environments, isLoading, infrastructuresHref }: Props) {
  if (isLoading) return <Skeleton h="320px" borderRadius="xl" />
  if (environments.length === 0) {
    return <FoldingGroupEmpty>No environment yet. Add one under Infrastructures.</FoldingGroupEmpty>
  }
  const path = promotionPath(mainEnvironments(environments))
  const summary = environmentsSummary(path)
  return (
    <Flex direction="column" gap="xl">
      <SectionHero eyebrow="Environments" title={summary.title} line={summary.line} />
      <PromotionPath environments={path} infrastructuresHref={infrastructuresHref} />
      <FeatureEnvironmentList rows={featureEnvironmentRows(environments)} />
    </Flex>
  )
}
