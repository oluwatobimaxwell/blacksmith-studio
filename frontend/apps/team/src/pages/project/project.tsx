import { Flex } from '@chakra-ui/react'
import { Skeleton, Text } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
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
import { useHomeSectionGroups } from './hooks/use-home-section-groups'
import { homeSectionWidenKey, showsHomeHeader } from './utils'

/**
 * The project home beside the studio's sidebar: the project's name over its sections as tabs, the one open under them. Overview is the project
 * at a glance and what waits on the reader; Sprint is the running sprint and the roadmap; Pull requests and
 * Environments are the code on its way and where it runs; Delivery is how it ships over time. A project with no
 * sprint, doc or environment yet shows one empty state without the tabs; while it loads, a placeholder.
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
  const groups = useHomeSectionGroups(section, overview)

  return (
    <ShellPage
      isEmpty={overview.isNew}
      widenKey={homeSectionWidenKey(section)}
      hasOwnWidthToggle
      header={
        isEmpty ? undefined : (
          <HomeSectionHeader
            section={section}
            projectName={projectName}
            health={overview.health}
            headline={overview.headline}
            codebaseHref={codebaseHref}
            infrastructuresHref={infrastructuresHref}
            groups={groups}
            showsIntro={showsHomeHeader(section, { isEmpty, hasSprint: Boolean(overview.sprint) })}
          />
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
    </ShellPage>
  )
}
