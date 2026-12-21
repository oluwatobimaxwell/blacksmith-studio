import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { PageHeader, Text } from '@blacksmith/ui-kit'
import { RouteTabs, type PageTab } from '../route-tabs'

interface Props {
  title: string
  /** Under the head, so a page that says more does not move its title or tabs. */
  description?: ReactNode
  /** The page's filters, view toggle and main button: on the tabs' row, or the title's with no tabs. */
  actions?: ReactNode
  /** The page's own views, each a route of its own, across its top under the title. */
  tabs?: readonly PageTab[]
  tabsLabel?: string
  /** The tab picked, when the address's path alone does not say. */
  activeTab?: string
  /** Switches the tabs itself, for views the page keeps: see `RouteTabs`. */
  onTabChange?: (href: string) => void
}

/** The head of a page beside the studio's sidebar, the same on every one: the title, then one row with the page's
 *  views as tabs on its left and its controls on its right. */
export function ShellPageHead({
  title,
  description,
  actions,
  tabs = [],
  tabsLabel = title,
  activeTab,
  onTabChange,
}: Props) {
  const hasTabs = tabs.length > 1
  return (
    <PageHeader title={title} actions={hasTabs ? undefined : actions} pb="none">
      {(hasTabs || description) && (
        <Flex direction="column" gap="md">
          {hasTabs && (
            <Flex align="center" justify="space-between" wrap="wrap" columnGap="lg" rowGap="sm">
              <Box minW={0} maxW="full" overflowX="auto">
                <RouteTabs tabs={tabs} ariaLabel={tabsLabel} active={activeTab} onChange={onTabChange} isInHead />
              </Box>
              {actions}
            </Flex>
          )}
          {description && (
            <Text as="div" variant="muted">
              {description}
            </Text>
          )}
        </Flex>
      )}
    </PageHeader>
  )
}
