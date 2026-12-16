import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Badge, Tab, TabList, Tabs } from '@blacksmith/ui-kit'
import { SUB_BAR_HEIGHT } from '@/shared/components/studio-frame'

export interface ViewTab<T extends string> {
  value: T
  label: string
  icon?: ReactNode
  /** How many it holds, shown beside its name; none at nought. */
  count?: number
}

interface Props<T extends string> {
  tabs: readonly ViewTab<T>[]
  value: T
  onChange: (value: T) => void
  /** What the tabs choose between, for a screen reader. */
  ariaLabel: string
  /** What sits at the row's far end, on the tabs' line: a count, an action. */
  end?: ReactNode
  /** Run as a bar the full width of what holds them, their line edge to edge, the tabs set in from its sides. */
  isBar?: boolean
}

/** Plain tabs switching what a view shows, each with its icon and how many it holds, running the view's width with
 *  anything for the view at their far end. */
export function ViewTabs<T extends string>({ tabs, value, onChange, ariaLabel, end, isBar }: Props<T>) {
  return (
    <Tabs
      w="full"
      flexShrink={0}
      index={tabs.findIndex((each) => each.value === value)}
      onChange={(index) => onChange(tabs[index]!.value)}
    >
      <TabList aria-label={ariaLabel} px={isBar ? 'lg' : undefined} h={isBar ? SUB_BAR_HEIGHT : undefined}>
        {tabs.map((each) => (
          <Tab key={each.value} gap="6px" h={isBar ? 'full' : undefined}>
            {each.icon}
            {each.label}
            {!!each.count && (
              <Badge intent="neutral" size="sm">
                {each.count}
              </Badge>
            )}
          </Tab>
        ))}
        {end && (
          <Box display="flex" alignItems="center" gap="md" ml="auto" pb={isBar ? undefined : 'xs'}>
            {end}
          </Box>
        )}
      </TabList>
    </Tabs>
  )
}
