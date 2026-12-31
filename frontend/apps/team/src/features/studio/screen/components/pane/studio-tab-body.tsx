import { Suspense, useDeferredValue, type ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import type { StudioTabContext } from '../../../apps/utils/built-in-screens'
import type { StudioTabsState } from '../../hooks/use-studio-tabs'
import { isKeptPage, type StudioPage } from '../../utils/studio-pages'
import { subjectId } from '../../utils/studio-subject'
import { switchingLook } from '../../utils/switching-look'
import { StudioMain } from '../studio-main'
import { KeptTabs } from './kept-tabs'
import { StudioLauncher } from './studio-launcher'
import { TabLoading } from './tab-loading'

type Props = StudioTabContext & {
  tabs: StudioTabsState
  /** The page of the tab shown; none with no tab open. */
  page: StudioPage | null
  /** A step or test case picked in the chat, shown in its own tab until it is closed or another tab is picked. */
  step: ReactNode
  /** The chat this one started from, for its own tab; none when it started on its own. */
  origin?: ReactNode
}

/** Under the tabs: a step picked in the chat, the shown tab's page, or, with no tab open, what can be opened; the tabs
 *  that keep their page stay drawn beneath, hidden. The page follows the tab picked as work that does not hold up the
 *  strip, which marks the tab at once: the page before stays, dimmed, until the next is drawn, its code loaded the
 *  first time. */
export function StudioTabBody({ tabs, page, step, origin = null, ...context }: Props) {
  const drawn = useDeferredValue(page)
  return (
    <Flex direction="column" flex={1} minH={0} {...switchingLook(drawn !== page)}>
      {step ??
        (drawn === null ? (
          <StudioLauncher items={tabs.launcher} menu={tabs.addMenu} />
        ) : (
          !isKeptPage(drawn) && (
            <Suspense fallback={<TabLoading />}>
              <StudioMain page={drawn} origin={origin} {...context} />
            </Suspense>
          )
        ))}
      <KeptTabs key={subjectId(context.subject)} page={step ? null : drawn} {...context} />
    </Flex>
  )
}
