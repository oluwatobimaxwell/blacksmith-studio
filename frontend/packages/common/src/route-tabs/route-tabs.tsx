import { useNavigate } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'
import { UnderlineTabs } from '@blacksmith/ui-kit'
import { useActiveRouteTab } from './use-active-route-tab'

export interface RouteTab {
  label: string
  icon: LucideIcon
  href: string
}

interface RouteTabsProps {
  tabs: readonly RouteTab[]
  ariaLabel: string
  /** The tab picked, when the address alone does not say, as for views in its query. */
  active?: string
}

/**
 * Pages that are one errand, side by side as underlined tabs. Each tab
 * is a route of its own, so a link to one is a link to it and the back
 * button walks the tabs. One tab is not a choice, so it draws nothing.
 */
export function RouteTabs({ tabs, ariaLabel, active: picked }: RouteTabsProps) {
  const navigate = useNavigate()
  const routed = useActiveRouteTab(tabs.map((tab) => tab.href))
  const active = picked ?? routed
  if (tabs.length < 2 || !active) return null

  return (
    <Box h="40px" borderBottomWidth="1px" borderColor="border.subtle">
      <UnderlineTabs
        ariaLabel={ariaLabel}
        tabs={tabs.map(({ href, label, icon: Icon }) => ({ value: href, label, icon: <Icon size={14} aria-hidden /> }))}
        value={active}
        onChange={(href) => navigate(href)}
      />
    </Box>
  )
}
