import { Link as RouterLink } from 'react-router-dom'
import { Button } from '@blacksmith/ui-kit'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import type { HeadlinePart } from '@/shared/components/headline-parts'
import { HomeStanding } from '../overview/home-standing'
import {
  homeSectionInfo,
  homeSectionLink,
  homeTabs,
  type HomeSection,
  type HomeSectionGroup,
  type ProjectHealth,
} from '../../utils'

interface Props {
  section: HomeSection
  projectName: string
  /** How the project stands, said under its name on the overview. */
  health: ProjectHealth
  headline: HeadlinePart[]
  codebaseHref: string
  infrastructuresHref: string
  /** The home's sections, for its tabs. */
  groups: readonly HomeSectionGroup[]
  /** Whether the section open says what it shows here; one that heads itself does not. */
  showsIntro: boolean
}

/** The home's head: the project's name, how it stands on the overview or what the open section shows and the page it
 *  summarises, then the sections as tabs, each with how many wait there. */
export function HomeSectionHeader({
  section,
  projectName,
  health,
  headline,
  codebaseHref,
  infrastructuresHref,
  groups,
  showsIntro,
}: Props) {
  const info = homeSectionInfo(section)
  const isOverview = section === 'overview'
  const opens = homeSectionLink(section, { codebase: codebaseHref, infrastructures: infrastructuresHref })
  const tabs = homeTabs(groups)
  return (
    <ShellPageHead
      title={projectName}
      description={
        isOverview ? <HomeStanding health={health} headline={headline} /> : showsIntro ? info.description : undefined
      }
      actions={
        opens && (
          <Button as={RouterLink} to={opens.href} variant="secondary" size="sm">
            {opens.label}
          </Button>
        )
      }
      tabs={tabs.tabs}
      activeTab={tabs.active}
    />
  )
}
