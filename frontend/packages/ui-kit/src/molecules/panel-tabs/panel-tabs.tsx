import type { ReactNode } from 'react'
import { Tab, TabList, TabPanel, TabPanels, Tabs, type TabsProps } from '../../atoms/tabs'

export interface PanelTabItem {
  /** Visible tab label. */
  label: ReactNode
  /** Panel body rendered when this tab is active. */
  content: ReactNode
  /** Optional stable key. Falls back to the index. */
  id?: string
}

export interface PanelTabsProps extends Omit<TabsProps, 'children'> {
  items: PanelTabItem[]
}

/**
 * Flat-array tabs. Takes `[{ label, content }, ...]` instead of
 * forcing callers to compose `Tabs → TabList → Tab × N → TabPanels →
 * TabPanel × N` by hand, and falls through every Chakra Tabs prop
 * (`variant`, `defaultIndex`, `onChange`, `isLazy`) so behaviour is
 * still tunable without unpacking the primitives.
 *
 * Two variants come from the kit's theme: `line` (default) underlines
 * the active tab, and `pill` sits the set in a recessed well with the
 * active one lifted to paper.
 */
export function PanelTabs({ items, ...rest }: PanelTabsProps) {
  return (
    <Tabs {...rest}>
      <TabList>
        {items.map((item, idx) => (
          <Tab key={item.id ?? idx}>{item.label}</Tab>
        ))}
      </TabList>
      <TabPanels>
        {items.map((item, idx) => (
          <TabPanel key={item.id ?? idx}>{item.content}</TabPanel>
        ))}
      </TabPanels>
    </Tabs>
  )
}
