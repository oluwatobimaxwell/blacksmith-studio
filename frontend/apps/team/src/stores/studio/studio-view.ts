import type { PreviewCodeTab } from '@/shared/utils/preview-code-tabs'
import type { ScreenWidth } from '@/shared/utils/screen-widths'

/** How the studio shows one chat: what is open beside it and in each tab. */
export interface StudioView {
  /** The tab shown beside the chat; '' for the chat alone. */
  page: string
  /** The tabs open beside the chat, in order, by key: a page, or a copy of one that opens more than once
   *  (`artifacts~2`). `page` is the key of the one shown. */
  tabs: readonly string[]
  /** What each copy of a page that opens more than once keeps of its own while another tab is shown, by its key; the
   *  shown one's is in the fields themselves. */
  tabViews: Readonly<Record<string, Partial<StudioView>>>
  /** What is shown beside the chat, as the studio names it; '' for its own choice. */
  side: string
  /** The step or test case picked in the chat, by reference; '' for none. */
  step: string
  /** The branch the Code and Changes tabs read, of those the chat works on; '' for the chat's own. */
  branch: string
  /** The file open on the Code tab, the Studio app it is a file of by id ('' for the repository's), and the line a
   *  search opened it at (0 for none). */
  file: string
  fileApp: string
  line: number
  /** The file whose diff is shown alone on Changes, and the turn shown on its own. */
  diff: string
  turn: string
  /** Which reviews the Reviews tab shows. */
  reviews: string
  /** The page open in the Design frame ('' for the site's front page), and the width it is shown at. */
  at: string
  width: string
  /** Whether the Tickets tab shows the project's work or the tickets this chat works, and where its work is open, as
   *  the app's own address of the sprints, the backlog or a sprint ('' for its start). */
  tickets: string
  work: string
  /** The test case open in the Test cases tab's drawer. */
  testCase: string
  /** Which artifacts the Artifacts tab lists, every one, the unread ones or this chat's, and the one open in it, by key. */
  artifacts: string
  artifact: string
  /** Which threats the Security tab lists, To fix, Fixed, Muted or this chat's, and the one open whole in it, by key. */
  security: string
  threat: string
  /** Where the Infrastructures tab is open, as the Infrastructures page's address; '' for its start. */
  infrastructures: string
  /** The place picked on the Security tab's radar, narrowing its threats to it; '' for the whole project. */
  place: string
  /** The Code tab's search: what was searched, how, and whether its results are hidden. */
  query: string
  matchCase: boolean
  regex: boolean
  resultsHidden: boolean
  /** The cursor is to be put in the Code tab's search box, once. */
  focusSearch: boolean
  /** A card dragged off a board in the Tickets tab is held over the chat's composer. */
  ticketHeld: boolean
  /** What each outside app's tab saved of its own view, as JSON, by the app's page, given back when its screen starts
   *  again; let go with its tab. */
  appStates: Readonly<Record<string, string>>
  /** How each outside app's tab is shown under its floating bar, by the app's page: its screen or its code, the width
   *  its screen is previewed at, and the file open in its code; let go with its tab. */
  appViews: Readonly<Record<string, AppTabView>>
  /** Each outside app's tab as last listed, by its page: its name and icon, to draw the tab with before the project's
   *  apps have loaded. */
  appTabs: Readonly<Record<string, AppTabName>>
}

/** How an outside app's tab is shown under its floating bar. */
export interface AppTabView {
  view: PreviewCodeTab
  viewport: ScreenWidth
  file: string
  /** The route its screen was on, which it opens on again; '' for the one its manifest names. */
  route: string
}

/** An outside app's tab as last listed: what it is called, its icon by the name the app gave it, and its own logo,
 *  where it has one; none in names kept before apps had logos. */
export interface AppTabName {
  label: string
  icon: string
  logoUrl?: string
}

/** A chat shown as the studio first shows it. */
export const EMPTY_STUDIO_VIEW: StudioView = {
  page: '',
  tabs: [],
  tabViews: {},
  side: '',
  step: '',
  branch: '',
  file: '',
  fileApp: '',
  line: 0,
  diff: '',
  turn: '',
  reviews: 'code',
  at: '',
  width: 'desktop',
  tickets: 'open',
  work: '',
  testCase: '',
  artifacts: 'all',
  artifact: '',
  security: 'open',
  threat: '',
  infrastructures: '',
  place: '',
  query: '',
  matchCase: false,
  regex: false,
  resultsHidden: false,
  focusSearch: false,
  ticketHeld: false,
  appStates: {},
  appViews: {},
  appTabs: {},
}

/** What of a chat's view is kept between visits: where it was, not what was being done there. */
export const KEPT_FIELDS = [
  'page',
  'tabs',
  'tabViews',
  'side',
  'branch',
  'file',
  'fileApp',
  'line',
  'diff',
  'turn',
  'reviews',
  'at',
  'width',
  'tickets',
  'work',
  'artifacts',
  'artifact',
  'security',
  'infrastructures',
  'place',
  'appStates',
  'appViews',
  'appTabs',
] as const satisfies readonly (keyof StudioView)[]

/** The parts of a chat's view that say where in the studio it is, which the browser's Back and Forward step through:
 *  its tabs, the one shown, and what each has open. How a page is scrolled, searched or sized is left out, and so is
 *  the page the Design frame shows, which follows the site's own links. */
export const PLACE_FIELDS = [
  'page',
  'tabs',
  'tabViews',
  'side',
  'step',
  'branch',
  'file',
  'fileApp',
  'diff',
  'turn',
  'reviews',
  'tickets',
  'work',
  'testCase',
  'artifacts',
  'artifact',
  'security',
  'threat',
  'infrastructures',
] as const satisfies readonly (keyof StudioView)[]
