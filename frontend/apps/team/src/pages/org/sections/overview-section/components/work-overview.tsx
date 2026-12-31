import { FolderKanban } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { Button, Flex, Skeleton } from '@blacksmith/ui-kit'
import type { WorkHome } from '../hooks/use-work-home'
import { useProjectSearch } from '../hooks/use-project-search'
import { NeedsYou } from './needs-you'
import { ProjectsBar } from './projects-bar'
import { ProjectsGrid } from './projects-grid'

/** The workspace's work on the page: what needs you, when anything does, then its projects, searched by name, as a
 *  grid of cards. */
export function WorkOverview({ home }: { home: WorkHome }) {
  const search = useProjectSearch(home.projects)
  if (home.isLoading) return <Skeleton h="160px" borderRadius="lg" />
  if (home.isError) {
    return (
      <PageEmpty
        icon={<FolderKanban />}
        title="Couldn't load the workspace's work"
        description="Try again in a moment."
        action={
          <Button variant="secondary" onClick={home.refetch}>
            Retry
          </Button>
        }
      />
    )
  }
  return (
    <Flex direction="column" gap="xl">
      {home.needs.length > 0 && <NeedsYou items={home.needs} />}
      <Flex as="section" aria-label="Projects" direction="column" gap="md">
        <ProjectsBar term={search.term} onTermChange={search.setTerm} newProjectHref={home.newProjectHref} />
        <ProjectsGrid projects={search.shown} links={home.links} term={search.term} />
      </Flex>
    </Flex>
  )
}
