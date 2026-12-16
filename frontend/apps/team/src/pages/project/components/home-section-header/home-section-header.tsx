import { Link as RouterLink } from 'react-router-dom'
import { Button, PageHeader } from '@blacksmith/ui-kit'
import { homeSectionInfo, homeSectionLink, type HomeSection } from '../../utils'

interface Props {
  section: HomeSection
  projectName: string
  projectDescription: string
  codebaseHref: string
  infrastructuresHref: string
}

/** The open section's heading: the project itself on the overview, else the section's name, what it shows, and the
 *  page it summarises. */
export function HomeSectionHeader({
  section,
  projectName,
  projectDescription,
  codebaseHref,
  infrastructuresHref,
}: Props) {
  const info = homeSectionInfo(section)
  const isOverview = section === 'overview'
  const opens = homeSectionLink(section, { codebase: codebaseHref, infrastructures: infrastructuresHref })
  return (
    <PageHeader
      title={isOverview ? projectName : info.label}
      description={isOverview ? projectDescription || info.description : info.description}
      actions={
        opens && (
          <Button as={RouterLink} to={opens.href} variant="secondary" size="sm">
            {opens.label}
          </Button>
        )
      }
    />
  )
}
