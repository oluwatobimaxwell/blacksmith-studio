import { lazy, type ComponentType } from 'react'
import type { InfrastructuresChatView } from '../../chat-view'

/** One of an environment's pages, by where it sits under the environment's address, and the page of one item under
 *  it (a deploy, a server) with the address param that names the item. */
export interface InfrastructurePage {
  segment: NonNullable<InfrastructuresChatView['page']>
  page: ComponentType
  item?: { param: string; page: ComponentType }
}

/** The section's start: its first environment, or adding the first. */
export const InfrastructuresIndex = lazy(() => import('../pages/infrastructures-index'))

/** Every page of an environment: what the rail page routes to and a studio tab opens alike. */
export const INFRASTRUCTURE_PAGES: readonly InfrastructurePage[] = [
  { segment: 'overview', page: lazy(() => import('../pages/environment-overview-page')) },
  {
    segment: 'deployments',
    page: lazy(() => import('../pages/environment-deployments-page')),
    item: { param: 'deploymentId', page: lazy(() => import('../pages/environment-deployment-page')) },
  },
  {
    segment: 'servers',
    page: lazy(() => import('../pages/environment-servers-page')),
    item: { param: 'serverId', page: lazy(() => import('../pages/environment-server-page')) },
  },
  { segment: 'variables', page: lazy(() => import('../pages/environment-variables-page')) },
  { segment: 'settings', page: lazy(() => import('../pages/environment-settings-page')) },
]

/** The page an environment's segment and item open; none for an address the section has no page at. */
export function infrastructurePageAt(segment: string, itemId: string): ComponentType | null {
  const page = INFRASTRUCTURE_PAGES.find((each) => each.segment === segment)
  return (itemId ? page?.item?.page : page?.page) ?? null
}
