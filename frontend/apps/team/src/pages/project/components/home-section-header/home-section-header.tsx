import { Link as RouterLink } from 'react-router-dom'
import { Button } from '@blacksmith/ui-kit'
import { ShellPageHead } from '@/shared/components/shell-page-head'
import { homeSectionInfo, homeSectionLink, homeTabs, type HomeSection, type HomeSectionGroup } from '../../utils'

interface Props {
  section: HomeSection
  projectName: string
  projectDescription: string
  codebaseHref: string
  infrastructuresHref: string
  /** The home's sections, for its tabs. */
  groups: readonly HomeSectionGroup[]
  /** Whether the section open says what it shows here; one that heads itself does not. */
  showsIntro: boolean
}

/** The home's head: the project's name, what the open section shows and the page it summarises, then the sections as
 *  tabs, each with how many wait there. */
export function HomeSectionHeader({
  section,
  projectName,
  projectDescription,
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
      description={isOverview ? projectDescription : showsIntro ? info.description : undefined}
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
