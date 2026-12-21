import type { ReactNode } from 'react'
import { PageHeader } from '@blacksmith/ui-kit'
import { RouteTabs, type RouteTab } from '@blacksmith/common/route-tabs'

interface Props {
  title: string
  description?: ReactNode
  actions?: ReactNode
  /** The page's own views, each a route of its own, across its top under the title. */
  tabs?: readonly RouteTab[]
  tabsLabel?: string
  /** The tab picked, when the address's path alone does not say. */
  activeTab?: string
}

/** The head of a page beside the studio's sidebar, as Claude's pages have it: the title and the page's actions, then
 *  its own views as tabs across its top. */
export function ShellPageHead({ title, description, actions, tabs = [], tabsLabel = title, activeTab }: Props) {
  return (
    <PageHeader title={title} description={description} actions={actions} pb="lg">
      <RouteTabs tabs={tabs} ariaLabel={tabsLabel} active={activeTab} />
    </PageHeader>
  )
}
