import { Box } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'
import { UnderlineTabs } from '@blacksmith/ui-kit'
import { usePlace } from '../place'
import { useActiveRouteTab } from './use-active-route-tab'

export interface PageTab {
  label: string
  href: string
}

export interface RouteTab extends PageTab {
  icon: LucideIcon
}

interface RouteTabsProps {
  tabs: readonly (PageTab & Partial<RouteTab>)[]
  ariaLabel: string
  /** The tab picked, when the address alone does not say, as for views in its query. */
  active?: string
  /** In a page's head, on the row its controls share: no rule under them, level with the buttons. */
  isInHead?: boolean
  /** Switches the tabs in place of going to their routes, for views a page keeps itself wherever it is open; each
   *  tab's `href` is then the view it names. */
  onChange?: (href: string) => void
}

/**
 * Pages that are one errand, side by side as underlined tabs. Each tab
 * is a route of its own, so a link to one is a link to it and the back
 * button walks the tabs. Moved through the place (`usePlace`): the app's
 * address, or inside a `PlaceScope` the pages it keeps in place. One tab
 * is not a choice, so it draws nothing.
 */
export function RouteTabs({ tabs, ariaLabel, active: picked, isInHead = false, onChange }: RouteTabsProps) {
  const place = usePlace()
  const routed = useActiveRouteTab(tabs.map((tab) => tab.href))
  const active = picked ?? routed
  if (tabs.length < 2 || !active) return null

  return (
    <Box {...(isInHead ? { h: '28px' } : { h: '40px', borderBottomWidth: '1px', borderColor: 'border.subtle' })}>
      <UnderlineTabs
        ariaLabel={ariaLabel}
        size={isInHead ? 'md' : 'sm'}
        tabs={tabs.map(({ href, label, icon: Icon }) => ({
          value: href,
          label,
          icon: Icon && <Icon size={14} aria-hidden />,
        }))}
        value={active}
        onChange={onChange ?? place.go}
      />
    </Box>
  )
}
