import { VStack } from '@chakra-ui/react'
import { SettingsSectionPage } from '@blacksmith/ui-kit'
import { useOrgContext } from '../../components/org-context'
import { AppsCard } from './components'
import { useAppsSection } from './hooks'

/** The workspace's apps: what the studio's tabs and its artifact types come from. Built-in apps are always on, for
 *  every project. */
export default function AppsSection() {
  const { workspaceId } = useOrgContext()
  const section = useAppsSection(workspaceId)
  return (
    <SettingsSectionPage
      title="Apps"
      description="Everything the studio has, from its tabs to the kinds of artifact, is an app. Built-in apps are always on, for every project."
      isLoading={section.isLoading}
    >
      <VStack align="stretch" spacing="lg">
        <AppsCard title="In the studio" description="The tabs that open beside a chat." apps={section.tabs} />
        <AppsCard
          title="Artifact types"
          description="The kinds of artifact people and agents make."
          apps={section.artifactTypes}
        />
        {section.others.length > 0 && (
          <AppsCard title="Other apps" description="Apps this workspace added." apps={section.others} />
        )}
      </VStack>
    </SettingsSectionPage>
  )
}
