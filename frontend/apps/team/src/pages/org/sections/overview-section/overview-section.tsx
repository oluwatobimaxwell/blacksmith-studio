import { Flex } from '@chakra-ui/react'
import { Alert, Page } from '@blacksmith/ui-kit'
import { JoinView } from '@/pages/projects/components/my-work-view/components/join-view'
import { useMyWorkView } from '@/pages/projects/components/my-work-view/hooks/use-my-work-view'
import { WorkOverview } from './components/work-overview'
import { WorkspaceEmpty } from './components/workspace-empty'
import { useWorkHome } from './hooks/use-work-home'

/**
 * The workspace's home, for everyone in it, in the project overview's shape: how its work and infrastructure stand,
 * what needs you, and its projects. A workspace with nothing to show is the page's empty state alone, and someone
 * added to a project they have not joined opens on its join steps.
 */
export default function OverviewSection() {
  const home = useWorkHome()
  const gate = useMyWorkView(home.isLoading || home.projects.length > 0)

  if (gate.isEmptyState) {
    return (
      <Page size="lg" isEmpty>
        <WorkspaceEmpty newProjectHref={home.newProjectHref} />
      </Page>
    )
  }

  return (
    <Page size="lg">
      <Flex direction="column" gap="xxl">
        {gate.errorMessage && <Alert intent="danger">Couldn&apos;t load your projects: {gate.errorMessage}</Alert>}
        {gate.isJoinState ? <JoinView data={gate.join} /> : <WorkOverview home={home} />}
      </Flex>
    </Page>
  )
}
