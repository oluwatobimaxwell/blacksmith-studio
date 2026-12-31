import { SimpleGrid } from '@chakra-ui/react'
import type { WorkProject } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { WorkProjectCard } from '@/shared/components/work-project-card'
import type { WorkLinks } from '../utils'

/** The projects as small cards, two to a row on a wide page; a quiet line when the search leaves none. */
export function ProjectsGrid({ projects, links, term }: { projects: WorkProject[]; links: WorkLinks; term: string }) {
  if (projects.length === 0) {
    return (
      <Text fontSize="14px" color="ink.muted">
        No project is called anything like “{term}”.
      </Text>
    )
  }
  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} spacing="sm">
      {projects.map((project) => (
        <WorkProjectCard key={project.id} project={project} href={links.project(project.id)} />
      ))}
    </SimpleGrid>
  )
}
