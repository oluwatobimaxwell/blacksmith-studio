import { Link as RouterLink } from 'react-router-dom'
import { Server } from 'lucide-react'
import { Button, Flex, Skeleton, Surface } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { CardEmpty } from '@/shared/components/dashboard-card'
import { environmentsSummary, featureEnvironmentRows, mainEnvironments, promotionPath } from '../../utils'
import { SectionHero } from '@blacksmith/common/section-hero'
import { FeatureEnvironmentList } from './feature-environment-list'
import { PromotionPath } from './promotion-path'

interface Props {
  environments: DeployTarget[]
  isLoading: boolean
  infrastructuresHref: string
}

/** Where the project runs: how its environments stand at a glance, then the road code takes through them, staging to
 *  production, and under it each branch deployed to an environment of its own. */
export function EnvironmentsSection({ environments, isLoading, infrastructuresHref }: Props) {
  if (isLoading) return <Skeleton h="320px" borderRadius="xl" />
  if (environments.length === 0) {
    return (
      <Surface p="lg">
        <CardEmpty icon={<Server size={13} strokeWidth={1.75} />}>
          No environment yet. Add one under Infrastructures.
        </CardEmpty>
      </Surface>
    )
  }
  const path = promotionPath(mainEnvironments(environments))
  const summary = environmentsSummary(path)
  return (
    <Flex direction="column" gap="lg">
      <SectionHero
        eyebrow="Environments"
        title={summary.title}
        line={summary.line}
        action={
          <Button as={RouterLink} to={infrastructuresHref} variant="secondary" size="sm" flexShrink={0}>
            Infrastructures
          </Button>
        }
      >
        <PromotionPath environments={path} infrastructuresHref={infrastructuresHref} />
      </SectionHero>
      <FeatureEnvironmentList rows={featureEnvironmentRows(environments)} />
    </Flex>
  )
}
