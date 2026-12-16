import { createElement, lazy, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { Home, ListTodo, Monitor, Server, Settings, ShieldCheck } from 'lucide-react'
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
  tourId?: string
  /** Its inner sidebar, loaded when first shown from the rail. */
  sidebar?: LazyExoticComponent<ComponentType>
  /** Not drawn in the rail, reached from the project's menu; its page keeps its sidebar. */
  isHidden?: boolean
}

const icon = (Icon: typeof Home): ReactNode => createElement(Icon, { size: 18, 'aria-hidden': true })

/** Each page's inner sidebar, loaded apart from the page: the rail shows one before its page is opened. */
const SIDEBAR_LOADERS = {
  home: () => import('@/pages/project/components/home-rail-sidebar'),
  sprints: () => import('@/pages/sprints/components/sprints-rail-sidebar'),
  docs: () => import('@/pages/project-docs/components/docs-rail-sidebar'),
  infrastructures: () => import('@/pages/project-infrastructures/components/infrastructures-rail-sidebar'),
  security: () => import('@/pages/project-security/components/security-rail-sidebar'),
  settings: () => import('@/pages/project-settings/components/settings-rail-sidebar'),
}

/** Every page's sidebar fetched ahead, so the first one shown from the rail is there at once. */
export function preloadRailSidebars(): void {
  Object.values(SIDEBAR_LOADERS).forEach((load) => void load())
}

/** The project's pages, as its rail lists them: the work and its docs first, then where the code runs, and the studio
 *  at the foot, each with its inner sidebar. The project's settings open from the project's menu, not the rail, and
 *  keep their sidebar. */
export const PROJECT_RAIL_PAGES: readonly ProjectRailPage[] = [
  {
    path: Path.Project,
    label: 'Home',
    icon: icon(Home),
    section: 'work',
    exact: true,
    sidebar: lazy(SIDEBAR_LOADERS.home),
  },
  {
    path: Path.Backlog,
    label: 'Work',
    icon: icon(ListTodo),
    section: 'work',
    tourId: 'nav-works',
    alsoOn: [Path.Sprints],
    sidebar: lazy(SIDEBAR_LOADERS.sprints),
  },
  {
    path: Path.ProjectDocs,
    label: ARTIFACT_WORDS.Docs,
    icon: icon(ArtifactsIcon),
    section: 'work',
    sidebar: lazy(SIDEBAR_LOADERS.docs),
  },
  {
    path: Path.ProjectInfrastructures,
    label: 'Infrastructures',
    shortLabel: 'Infra',
    icon: icon(Server),
    section: 'code',
    sidebar: lazy(SIDEBAR_LOADERS.infrastructures),
  },
  {
    path: Path.ProjectSecurity,
    label: 'Security',
    icon: icon(ShieldCheck),
    section: 'code',
    sidebar: lazy(SIDEBAR_LOADERS.security),
  },
  { path: Path.ProjectStudio, label: 'Studio', icon: icon(Monitor), section: 'foot' },
  {
    path: Path.ProjectSettings,
    label: 'Settings',
    icon: icon(Settings),
    section: 'foot',
    sidebar: lazy(SIDEBAR_LOADERS.settings),
    isHidden: true,
  },
]
