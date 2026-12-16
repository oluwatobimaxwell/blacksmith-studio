import { useMemo, type ReactNode } from 'react'
import type { Deployment } from '@blacksmith/api'
import { ActivityBars } from '../../environments/tabs/deployments/components/activity-bars'
import { deployActivity } from '../../environments/tabs/deployments/utils/deploy-activity'
import { deploymentsSummary } from '../../environments/tabs/deployments/utils/deployments-summary'
import { SectionHero } from '../../section-hero'

interface Props {
  name: string
  deployments: Deployment[]
  /** Deploying it, where it deploys at all. */
  action?: ReactNode
}

/** The head of an environment's Deployments: how many deploys there have been and how they ended, deploying it, and
 *  the last month of them a bar a day. */
export function DeploymentsHero({ name, deployments, action }: Props) {
  const summary = deploymentsSummary(deployments)
  const activity = useMemo(() => deployActivity(deployments), [deployments])
  return (
    <SectionHero eyebrow={name} title={summary.title} line={summary.line} action={action}>
      <ActivityBars days={activity} />
    </SectionHero>
  )
}
