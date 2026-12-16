import { FolderKanban } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { Button, Flex, Skeleton } from '@blacksmith/ui-kit'
import type { WorkHome } from '../hooks/use-work-home'
import { NeedsYou } from './needs-you'
import { ProjectsList } from './projects-list'
import { WorkHero } from './work-hero'

/** The workspace's work and infrastructure, top to bottom: how it stands, what needs you, and its projects. */
export function WorkOverview({ home }: { home: WorkHome }) {
  if (home.isLoading) return <Skeleton h="420px" borderRadius="xl" />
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
      <WorkHero home={home} />
      <NeedsYou items={home.needs} />
      {home.projects.length > 0 && <ProjectsList projects={home.projects} links={home.links} />}
    </Flex>
  )
}
