import { Code2 } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Alert, Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import { SectionPlaceholder } from '../../components/section-placeholder'
import { AccessChecklist } from './components/access-checklist'
import { ProbeCard } from './components/probe-card'
import { SnapshotCard } from './components/snapshot-card'
import { useCodebaseAccessSection } from './hooks/use-codebase-access-section'

export default function CodebaseAccessSection() {
  const { projectId } = useParams<{ projectId: string }>()
  const section = useCodebaseAccessSection(projectId)

  if (!projectId) return null

  if (section.errorMessage && !section.status) {
    return <SectionPlaceholder icon={Code2} title="Couldn't load codebase status" description={section.errorMessage} />
  }

  return (
    <SettingsSectionPage
      title="Code Sandbox"
      description="What your agents can and can't read from your repo, and how to fix the gaps."
      isLoading={section.isLoading && !section.status}
    >
      <Flex direction="column" gap="lg">
        {section.status && !section.isReady && (
          <Alert intent="info" title="Not all checks have passed">
            Agents may not be able to read your codebase until every gate below is green.
          </Alert>
        )}

        <AccessChecklist gates={section.gates} />

        <SnapshotCard
          status={section.status}
          isRebuilding={section.isRebuilding}
          onRebuild={section.rebuild}
          rebuildError={section.rebuildError}
          isGithubReady={section.isGithubReady}
          canRemove={section.canRemove}
          isRemoving={section.isRemoving}
          onRemove={section.remove}
          removeError={section.removeError}
        />

        <ProbeCard
          result={section.probeResult}
          isProbing={section.isProbing}
          onProbe={section.probe}
          probeError={section.probeError}
          isGithubReady={section.isGithubReady}
        />
      </Flex>
    </SettingsSectionPage>
  )
}
