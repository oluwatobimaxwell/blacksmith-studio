import type { ReactNode } from 'react'
import { Tab, TabList, TabPanel, TabPanels, Tabs, type TabPanelProps, type TabPanelsProps } from '@blacksmith/ui-kit'

export interface IdTab {
  id: string
  label: string
  content: ReactNode
}

interface IdTabsProps {
  tabs: IdTab[]
  /** The tab up, by id; an unknown one falls back to the first. */
  value: string
  onChange: (id: string) => void
  /** Side padding of the tab strip, to line up with the surface it sits on. */
  gutter?: TabPanelsProps['px']
  /** The strip's own ground, so it matches the surface it sits on as it sticks. The page's canvas by default. */
  stripBg?: TabPanelsProps['bg']
  panelsProps?: TabPanelsProps
  /** Each panel's own box: its padding, where the content brings none. */
  panelProps?: TabPanelProps
  /** Stretch to the height of a column parent and hand that height on
   *  to the tab up, for content that pins something to its foot. */
  fillHeight?: boolean
}

/** Line tabs named by id rather than position, so the one up can live
 *  in the URL. The strip sticks to the top of whatever scrolls them,
 *  and only the tab up is mounted. */
export function IdTabs({
  tabs,
  value,
  onChange,
  gutter,
  stripBg = 'surface.canvas',
  panelsProps,
  panelProps,
  fillHeight = false,
}: IdTabsProps) {
  const index = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === value),
  )
  const fill = fillHeight ? { flex: '1 0 auto', display: 'flex', flexDirection: 'column' as const } : {}
  return (
    <Tabs variant="line" isLazy index={index} onChange={(i) => onChange(tabs[i]?.id ?? tabs[0]!.id)} {...fill}>
      <TabList position="sticky" top={0} zIndex={1} bg={stripBg} px={gutter}>
        {tabs.map((tab) => (
          <Tab key={tab.id}>{tab.label}</Tab>
        ))}
      </TabList>
      <TabPanels {...fill} {...panelsProps}>
        {tabs.map((tab) => (
          <TabPanel key={tab.id} {...fill} sx={{ '&[hidden]': { display: 'none' } }} {...panelProps}>
            {tab.content}
          </TabPanel>
        ))}
      </TabPanels>
    </Tabs>
  )
}
