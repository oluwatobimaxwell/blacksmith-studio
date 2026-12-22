import { Skeleton, Text } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { MyTasksDetail } from '@blacksmith/common/my-tasks'
import { HomeHeader, OverviewSection, ProjectEmpty } from './components'
import { useHomeFacts, useMyTasksPanel, useOverview, useSinceLastLook } from './hooks'

/**
 * The project home beside the studio's sidebar: the project's name and how it stands, over the project at a glance and
 * what waits on the reader. A project with no sprint, doc or environment yet shows one empty state; while it loads, a
 * placeholder. Every task of yours opens beside it, in the page's right-hand panel.
 */
export default function ProjectPage() {
  const overview = useOverview()
  const myTasks = useMyTasksPanel()
  const since = useSinceLastLook({
    projectId: overview.projectId,
    docs: overview.docs,
    environments: overview.environments,
  })
  const { projectName, isEmpty } = useHomeFacts(overview)

  return (
    <ShellPage
      isEmpty={overview.isNew}
      header={
        isEmpty ? undefined : (
          <HomeHeader projectName={projectName} health={overview.health} headline={overview.headline} />
        )
      }
      detail={<MyTasksDetail />}
      isDetailOpen={myTasks.isOpen}
      onDetailClose={myTasks.close}
      detailHeader={
        <Text fontSize="13px" fontWeight={600}>
          My tasks
        </Text>
      }
      detailWidth={{ base: '100%', md: '560px' }}
      persistDetailWidthKey="project:my-tasks-width"
    >
      {overview.isLoading ? (
        <Skeleton h="320px" borderRadius="lg" />
      ) : overview.isNew ? (
        <ProjectEmpty />
      ) : (
        <OverviewSection {...overview} since={since} onOpenMyTasks={myTasks.open} />
      )}
    </ShellPage>
  )
}
