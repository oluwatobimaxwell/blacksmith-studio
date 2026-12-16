import { Link as RouterLink } from 'react-router-dom'
import { FolderKanban } from 'lucide-react'
import type { WorkProject } from '@blacksmith/api'
import { Flex, Link, RecordFrame } from '@blacksmith/ui-kit'
import { DashboardCardHead } from '@/shared/components/dashboard-card'
import type { WorkLinks } from '../utils'
import { WorkProjectRow } from '@/shared/components/work-project-row'

/** The most projects listed here; every one is on the Projects page. */
const SHOWN = 8

/** The projects, most recently worked on first, a row each. */
export function ProjectsList({ projects, links }: { projects: WorkProject[]; links: WorkLinks }) {
  return (
    <Flex as="section" aria-label="Projects" direction="column" gap="sm">
      <DashboardCardHead
        title="Projects"
        icon={<FolderKanban size={13} strokeWidth={1.75} />}
        action={
          <Link as={RouterLink} to={links.projects} fontSize="12px" color="ink.muted">
            View all
          </Link>
        }
      />
      <RecordFrame>
        {projects.slice(0, SHOWN).map((project) => (
          <WorkProjectRow key={project.id} project={project} href={links.project(project.id)} />
        ))}
      </RecordFrame>
    </Flex>
  )
}
