import { SPRINT_WIDEN_KEY } from '@/shared/utils'
import { GitPullRequest, LayoutDashboard, LayoutGrid, Server, TrendingUp, type LucideIcon } from 'lucide-react'

/** The project home's sections, each opened from its inner sidebar. */
export type HomeSection = 'overview' | 'sprint' | 'pull-requests' | 'environments' | 'delivery'

export interface HomeSectionInfo {
  id: HomeSection
  label: string
  icon: LucideIcon
  /** The sidebar group it sits in; unset for the one at the top. */
  group?: string
  /** Under the section's title. */
  description: string
}

/** Every section of the project home, in the sidebar's order. */
const HOME_SECTION_INFO: Record<HomeSection, Omit<HomeSectionInfo, 'id'>> = {
  overview: {
    label: 'Overview',
    icon: LayoutDashboard,
    description: 'How the project stands today and what waits on you.',
  },
  sprint: {
    label: 'Sprint',
    icon: LayoutGrid,
    group: 'Work',
    description: 'The running sprint, how its work stands, and the sprints around it.',
  },
  'pull-requests': {
    label: 'Pull requests',
    icon: GitPullRequest,
    group: 'Code',
    description: "The running sprint's open pull requests, the ones ready to merge first.",
  },
  environments: {
    label: 'Environments',
    icon: Server,
    group: 'Code',
    description: 'Where the project runs, and what each environment serves now.',
  },
  delivery: {
    label: 'Delivery',
    icon: TrendingUp,
    group: 'Insights',
    description: 'How the project ships over time, against the period before.',
  },
}

/** The section's sidebar entry and heading. */
export function homeSectionInfo(section: HomeSection): HomeSectionInfo {
  return { id: section, ...HOME_SECTION_INFO[section] }
}

/** Every section, in the sidebar's order. */
export const HOME_SECTIONS: readonly HomeSectionInfo[] = (Object.keys(HOME_SECTION_INFO) as HomeSection[]).map(
  homeSectionInfo,
)

/** Sections whose top block heads them in place of the home's title: the overview's hero, and the SectionHero of the
 *  pull requests, environments and delivery. */
const SELF_HEADED: readonly HomeSection[] = ['overview', 'pull-requests', 'environments', 'delivery']

/** Whether the home heads the open section with its own title: not on an empty project, which is one empty state, nor
 *  on a section that heads itself, nor over a running sprint, which brings its own header. */
export function showsHomeHeader(
  section: HomeSection,
  { isEmpty, hasSprint }: { isEmpty: boolean; hasSprint: boolean },
): boolean {
  return !isEmpty && !SELF_HEADED.includes(section) && !(section === 'sprint' && hasSprint)
}

/** The search param the open section is kept in. */
export const HOME_SECTION_PARAM = 'section'

/** A section's address on the project home: the home itself for the overview. */
export function homeSectionHref(homeHref: string, section: HomeSection): string {
  return section === 'overview' ? homeHref : `${homeHref}?${HOME_SECTION_PARAM}=${section}`
}

/** The page a section summarises, opened from its heading, if it has one beyond the home. */
export function homeSectionLink(
  section: HomeSection,
  hrefs: { codebase: string; infrastructures: string },
): { label: string; href: string } | null {
  if (section === 'pull-requests') return { label: 'Codebase', href: hrefs.codebase }
  if (section === 'environments') return { label: 'Infrastructures', href: hrefs.infrastructures }
  return null
}

/** The sections that can be widened to the whole screen, under the key the width is kept by: the sprint shares the
 *  sprint page's, so it is as wide here as there. */
export function homeSectionWidenKey(section: HomeSection): string | undefined {
  return section === 'sprint' ? SPRINT_WIDEN_KEY : undefined
}
