import { useShortcuts } from '@blacksmith/common/shortcuts'
import { tabBadges } from '../utils/tab-badges'
import { addMenuEntry } from '../utils/add-menu-entry'
import { launcherGroups, splitOutsideApps } from '../utils/launcher-groups'
import { stepTabOf } from '../utils/step-tab'
import { isOffered, studioPagesFor } from '../utils/studio-pages'
import { subjectId, type StudioSubject } from '../utils/studio-subject'
import { tabPageOf } from '../utils/tab-keys'
import type { PanelSelection } from '../../side-panel/utils/panel-selection'
import { useOutsideTabs } from '../../apps/hooks/use-outside-tabs'
import { useAppsTheAgentOpens } from './use-apps-the-agent-opens'
import { useStudioPage } from './use-studio-page'

interface Args {
  subject: StudioSubject
  /** How many files the work changed; 0 where nothing is changed. */
  changedFiles: number
  /** How the test cases stand. */
  tests: { failed: number; left: number }
  /** A step or test case picked in the chat, open in a tab of its own after the others; none when none is. */
  step: PanelSelection | null
  /** Puts the step away, back to the tab under it. */
  closeStep: () => void
}

/** Each offered page opened by its shortcut. The tabs open beside the chat, each with where it opens and closes, whether
 *  it is the one open, and its count, then the step picked in the chat, shown over the rest while it is open; a tab of a
 *  page open in more than one names what it shows. What the launcher and the "+" menu offer to open, the "+" menu a new
 *  tab of a page that opens in more than one. Counts are the files changed and
 *  the test cases failing or left. */
export function useStudioTabs({ subject, changedFiles, tests, step, closeStep }: Args) {
  const { shownKey, tabs, open, openNew, show, close, move } = useStudioPage(subject)
  const chatId = subjectId(subject)
  const badges = tabBadges({ changedFiles, tests })
  useAppsTheAgentOpens(subject, open)
  const all = [...studioPagesFor(subject.kind), ...useOutsideTabs(subject.kind).tabs].map((entry) => ({
    ...entry,
    onOpen: () => open(entry.value),
    badge: badges[entry.value],
  }))
  const offered = all.filter(isOffered)
  const addable = splitOutsideApps(offered.filter((entry) => entry.repeats || !tabs.includes(entry.value)))
  useShortcuts(offered.flatMap((entry) => (entry.shortcut ? [{ combo: entry.shortcut, onTrigger: entry.onOpen }] : [])))
  return {
    open: [
      ...tabs.flatMap((key) =>
        all
          .filter((entry) => entry.value === tabPageOf(key))
          .map((entry) => ({
            ...entry,
            key,
            onOpen: () => show(key),
            onClose: () => close(key),
            isActive: key === shownKey && !step,
            copy: entry.repeats ? { chatId, key } : null,
          })),
      ),
      ...(step ? [stepTabOf(step, closeStep)] : []),
    ],
    /** The tabs that can be dragged into a new order, by key: those open, not the step picked in the chat. */
    order: { keys: tabs, onMove: move },
    /** What the launcher offers: the pages Studio comes with, and the outside apps apart. */
    launcher: splitOutsideApps(offered),
    /** The "+" menu: the chat it is for, the pages Studio comes with in the launcher's order, then the outside apps,
     *  less those open once already; a new tab of a page that opens in more than one. */
    addMenu: {
      target: subject,
      pages: launcherGroups(addable.studio).flatMap(({ items }) => items.map((entry) => addMenuEntry(entry, openNew))),
      apps: addable.apps.map((entry) => addMenuEntry(entry, openNew)),
    },
    /** The chat this one started from, opened as a tab. */
    origin: { onOpen: () => open('origin') },
    /** Changes, opened as a tab, and how many files. */
    changes: { onOpen: () => open('changes'), count: changedFiles },
  }
}

export type StudioTabsState = ReturnType<typeof useStudioTabs>
export type StudioOpenTab = StudioTabsState['open'][number]
export type StudioLauncherItem = StudioTabsState['launcher']['studio'][number]
export type StudioAddMenu = StudioTabsState['addMenu']
