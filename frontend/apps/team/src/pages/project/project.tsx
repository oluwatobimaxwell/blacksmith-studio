import { Flex } from '@chakra-ui/react'
import { Page, Skeleton, Text } from '@blacksmith/ui-kit'
import { MyTasksDetail } from '@blacksmith/common/my-tasks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import {
  DeliverySection,
  EnvironmentsSection,
  HomeSectionHeader,
  OverviewSection,
  ProjectEmpty,
  PullRequestSection,
  SprintSection,
} from './components'
import { useHomeFacts, useHomeSection, useMyTasksPanel, useOverview, useSinceLastLook } from './hooks'
import { homeSectionWidenKey, showsHomeHeader } from './utils'

/**
 * The project home as a rail page: the section open, beside the inner sidebar of its sections the frame draws. Overview is the project
 * at a glance and what waits on the reader; Sprint is the running sprint and the roadmap; Pull requests and
 * Environments are the code on its way and where it runs; Delivery is how it ships over time. A project with no
 * sprint, doc or environment yet shows one empty state without the sidebar; while it loads, a placeholder.
 * Every task of yours opens beside it, in the page's right-hand panel.
 */
export default function ProjectPage() {
  const p = useBuildPath()
  const overview = useOverview()
  const section = useHomeSection()
  const myTasks = useMyTasksPanel()
  const since = useSinceLastLook({
    projectId: overview.projectId,
    docs: overview.docs,
    environments: overview.environments,
  })
  const { projectName, codebaseHref, isEmpty } = useHomeFacts(overview)
  const infrastructuresHref = p.build(Path.ProjectInfrastructures)

  return (
    <Page
      size="lg"
      isEmpty={overview.isNew}
      widenKey={homeSectionWidenKey(section)}
      hasOwnWidthToggle
      header={
        showsHomeHeader(section, { isEmpty, hasSprint: Boolean(overview.sprint) }) ? (
          <HomeSectionHeader
            section={section}
            projectName={projectName}
            projectDescription={overview.project?.description ?? ''}
            codebaseHref={codebaseHref}
            infrastructuresHref={infrastructuresHref}
          />
        ) : undefined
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
        <Flex direction="column" gap="md">
          {section === 'overview' && <OverviewSection {...overview} since={since} onOpenMyTasks={myTasks.open} />}
          {section === 'sprint' && <SprintSection {...overview} />}
          {section === 'pull-requests' && (
            <PullRequestSection
              pullRequests={overview.pullRequests}
              taskHref={overview.taskHref}
              previewHref={overview.previewHref}
              codebaseHref={codebaseHref}
            />
          )}
          {section === 'environments' && (
            <EnvironmentsSection
              environments={overview.environments}
              isLoading={overview.isLoadingEnvironments}
              infrastructuresHref={infrastructuresHref}
            />
          )}
          {section === 'delivery' && <DeliverySection />}
        </Flex>
      )}
    </Page>
  )
}
