import { Github } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useGithubStatus } from '@/api/hooks/github'
import { useProject } from '@/api/hooks/projects'
import { BRAND_NAME } from '@/shared/brand'
import { SectionPlaceholder } from '../../components/section-placeholder'
import { ConnectionCard } from './components/connection-card'
import { DefaultBranchRow } from './components/default-branch-row'
import { IntegrationChecklist } from './components/integration-checklist'
import { useIntegrationStatus } from './hooks/use-integration-status'

export default function GithubSection() {
  const { projectId } = useParams<{ projectId: string }>()
  const { data: project, isLoading, isError } = useProject(projectId)
  const status = useGithubStatus(projectId, { project })

  if (isLoading || status.isLoading) {
    return (
      <SettingsSectionPage
        title="GitHub"
        description={`Where your work lives, and how ${BRAND_NAME} reads and writes to it.`}
        isLoading
      >
        {null}
      </SettingsSectionPage>
    )
  }

  if (isError || !project) {
    return (
      <SectionPlaceholder
        icon={Github}
        title="Couldn't load project"
        description="Refresh the page or try again in a moment."
      />
    )
  }

  return <GithubContent project={project} />
}

function GithubContent({ project }: { project: NonNullable<ReturnType<typeof useProject>['data']> }) {
  const status = useGithubStatus(project.id, { project })
  const integration = useIntegrationStatus({
    project,
    appInstalled: status.hasApp,
  })

  return (
    <SettingsSectionPage
      title="GitHub"
      description={`Where your work lives, and how ${BRAND_NAME} reads and writes to it.`}
    >
      <Flex direction="column" gap="lg">
        <ConnectionCard project={project} />

        {status.isConnected && (
          <>
            <IntegrationChecklist status={integration} />
            <DefaultBranchRow projectId={project.id} />
          </>
        )}
      </Flex>
    </SettingsSectionPage>
  )
}
