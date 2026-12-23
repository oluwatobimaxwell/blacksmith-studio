import { createElement, type ReactNode } from 'react'
import { LayoutDashboard, ListTodo, Monitor, Server, Settings, ShieldCheck } from 'lucide-react'
import { Path } from '@/router/paths'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { ArtifactsIcon } from '@/features/docs/utils'

/** The parts of the project the rail groups its pages by: the work and what it is written from, and the code that
 *  runs it. */
type ProjectRailSection = 'work' | 'code' | 'foot'

export interface ProjectRailPage {
  path: Path
  label: string
  /** On a phone's tab, where the full name would not fit. */
  shortLabel?: string
  icon: ReactNode
  section: ProjectRailSection
  /** Open only at its own address, not under it. */
  exact?: boolean
  /** Other pages it is open on, as one part of the project. */
  alsoOn?: readonly Path[]
  /** Where it goes on a project that runs on Flow, in place of `path`. */
  onFlow?: Path
  tourId?: string
  /** Not listed, reached from the project's menu. */
  isHidden?: boolean
}

const icon = (Icon: typeof LayoutDashboard): ReactNode => createElement(Icon, { size: 18, 'aria-hidden': true })

/** The project's pages, as its rail lists them: the work and its docs first, then where the code runs, and the studio
 *  at the foot. The project's settings open from the project's menu, not the list. */
export const PROJECT_RAIL_PAGES: readonly ProjectRailPage[] = [
  {
    path: Path.ProjectOverview,
    label: 'Overview',
    icon: icon(LayoutDashboard),
    section: 'work',
  },
  {
    path: Path.Backlog,
    label: 'Work',
    icon: icon(ListTodo),
    section: 'work',
    tourId: 'nav-works',
    alsoOn: [Path.Sprints, Path.FlowBoard],
    onFlow: Path.FlowBoard,
  },
  {
    path: Path.ProjectDocs,
    label: ARTIFACT_WORDS.Docs,
    icon: icon(ArtifactsIcon),
    section: 'work',
  },
  {
    path: Path.ProjectInfrastructures,
    label: 'Infrastructures',
    shortLabel: 'Infra',
    icon: icon(Server),
    section: 'code',
  },
  {
    path: Path.ProjectSecurity,
    label: 'Security',
    icon: icon(ShieldCheck),
    section: 'code',
  },
  { path: Path.ProjectStudio, label: 'Studio', icon: icon(Monitor), section: 'foot' },
  {
    path: Path.ProjectSettings,
    label: 'Settings',
    icon: icon(Settings),
    section: 'foot',
    isHidden: true,
  },
]
