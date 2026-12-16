import { createElement, type ReactElement } from 'react'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import {
  Code2,
  FileDiff,
  FlaskConical,
  Globe,
  ListTodo,
  MessageSquareCode,
  MessagesSquare,
  MonitorSmartphone,
  ScanSearch,
  Server,
  ShieldCheck,
} from 'lucide-react'
import { ArtifactsIcon } from '@/features/docs/utils'
import type { StudioView } from '@/stores'
import type { StudioSubject } from './studio-subject'

export type StudioPage =
  | 'changes'
  | 'code'
  | 'tests'
  | 'design'
  | 'review'
  | 'reviewer'
  | 'tickets'
  | 'artifacts'
  | 'security'
  | 'infrastructures'
  | 'preview'
  | 'origin'

/** Where a page sits in the work: doing it, checking it, or shipping it. */
export type StudioPageGroup = 'Work' | 'Check' | 'Ship'

interface StudioPageEntry {
  value: StudioPage
  label: string
  /** What it is for, in a line, on hover in the launcher. */
  hint: string
  group: StudioPageGroup
  icon: ReactElement
  /** Opened only from somewhere else, never offered by the launcher or the "+" menu. */
  isUnlisted?: boolean
  /** Opens it from anywhere in the studio (`useShortcuts`): ⌘ and a letter on a Mac, Ctrl and it on Windows and Linux.
   *  The letters leave out the keys a browser never gives up (T, N, W, Q), editing (A, C, V, X, Z, Y), search (K),
   *  saving (S), finding (F, G), and R, which would stop the page reloading. */
  shortcut?: string
  /** For a page that opens in more than one tab at once: the fields each tab of it keeps of its own, and the one
   *  that says what it shows, by which a tab already showing it is found. */
  repeats?: { own: readonly (keyof StudioView)[]; identity: keyof StudioView }
}

const icon = (Icon: typeof Code2) => createElement(Icon, { size: 15, 'aria-hidden': true })

/** What the studio opens as tabs beside the chat, in the words of someone who is not a developer, in the order the work
 *  goes: doing it, checking it, shipping it. Going live, the branch on an environment of its own, also has its own
 *  button in the bar. Which a studio offers goes by its kind (`studioPagesFor`). */
export const STUDIO_PAGES: readonly StudioPageEntry[] = [
  {
    value: 'origin',
    label: 'Your chat',
    hint: 'The chat this one started from',
    group: 'Work',
    icon: icon(MessagesSquare),
    isUnlisted: true,
  },
  {
    value: 'tickets',
    label: 'Tickets',
    hint: "What this chat works on, and the project's sprints to manage",
    group: 'Work',
    icon: icon(ListTodo),
    shortcut: 'mod+i',
    repeats: { own: ['tickets', 'work', 'ticket'], identity: 'ticket' },
  },
  {
    value: 'artifacts',
    label: ARTIFACT_WORDS.Docs,
    hint: 'The plans, specs and files the work goes by',
    group: 'Work',
    icon: icon(ArtifactsIcon),
    repeats: { own: ['artifacts', 'artifact'], identity: 'artifact' },
  },
  {
    value: 'code',
    label: 'Code',
    hint: 'The branch, file by file',
    group: 'Work',
    icon: icon(Code2),
    shortcut: 'mod+e',
  },
  {
    value: 'changes',
    label: 'Changes',
    hint: 'Everything the work changed',
    group: 'Work',
    icon: icon(FileDiff),
    shortcut: 'mod+d',
  },
  {
    value: 'tests',
    label: 'Test cases',
    hint: 'Cases to check before it ships',
    group: 'Check',
    icon: icon(FlaskConical),
    shortcut: 'mod+u',
  },
  {
    value: 'review',
    label: 'Reviews',
    hint: 'Comments on the code and notes on the design',
    group: 'Check',
    icon: icon(MessageSquareCode),
    shortcut: 'mod+b',
  },
  {
    value: 'security',
    label: 'Security',
    hint: 'What the scans found, to fix from this chat',
    group: 'Check',
    icon: icon(ShieldCheck),
  },
  {
    value: 'reviewer',
    label: 'Code review',
    hint: 'The code review as it reads the change',
    group: 'Check',
    icon: icon(ScanSearch),
    isUnlisted: true,
  },
  {
    value: 'design',
    label: 'Previews',
    hint: 'How it looks, to snip and note',
    group: 'Check',
    icon: icon(MonitorSmartphone),
    shortcut: 'mod+p',
  },
  {
    value: 'infrastructures',
    label: 'Infrastructures',
    hint: 'Where the project runs: its environments, deploys and servers',
    group: 'Ship',
    icon: icon(Server),
  },
  {
    value: 'preview',
    label: 'Go live',
    hint: 'The branch on an environment of its own',
    group: 'Ship',
    icon: icon(Globe),
    shortcut: 'mod+l',
  },
]

/** The page a chat's view names; none for the chat alone, or one the studio does not have. */
export function studioPageOf(view: string | undefined): StudioPage | null {
  return STUDIO_PAGES.find((page) => page.value === view)?.value ?? null
}

/** How a page opens in more than one tab at once; null for a page open once at most. */
export const repeatsOf = (page: StudioPage | null) => STUDIO_PAGES.find((each) => each.value === page)?.repeats ?? null

/** Whether the launcher and the "+" menu offer a page, rather than it opening only from elsewhere. */
export const isOffered = (page: Pick<StudioPageEntry, 'isUnlisted'>): boolean => !page.isUnlisted

/** The pages each kind of studio offers: a ticket's has none of a chat's own, and a plain chat, which changes nothing,
 *  only those for reading and managing the project, with the code read-only. */
const PAGES_BY_KIND: Record<StudioSubject['kind'], readonly StudioPage[]> = {
  task: ['origin', 'code', 'changes', 'tests', 'review', 'reviewer', 'design', 'preview'],
  session: STUDIO_PAGES.map((page) => page.value),
  chat: ['tickets', 'artifacts', 'code', 'security', 'infrastructures'],
}

/** The pages a studio of this kind offers, in the order the work goes. */
export function studioPagesFor(kind: StudioSubject['kind']): readonly StudioPageEntry[] {
  return STUDIO_PAGES.filter((page) => PAGES_BY_KIND[kind].includes(page.value))
}

/** What a page is called, on its tab and over its own content. */
export const pageLabel = (page: StudioPage) => STUDIO_PAGES.find((each) => each.value === page)!.label
