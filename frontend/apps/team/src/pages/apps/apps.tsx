import { HStack, VStack } from '@chakra-ui/react'
import { Alert } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import { AddAppButton, AppInstaller, AppsBeingBuilt, AppsToolbar, BuildAppButton, UploadedApps } from './components'
import { BuildAppDialog } from '@/features/app-builder'
import { useAppsPage } from './hooks'

/** The apps this workspace adds, by category and searchable, as a page beside the sidebar. What Studio comes with is
 *  not listed: it is always on, for every project. */
export default function AppsPage() {
  const page = useAppsPage()
  const actions = (
    <HStack spacing="sm">
      {page.hasApps && <AppsToolbar query={page.query} onQuery={page.setQuery} />}
      {page.canBuild && <BuildAppButton onBuild={page.builder.onOpen} />}
      {page.canUpload && <AddAppButton onAdd={page.installer.onOpen} />}
    </HStack>
  )
  return (
    <ShellPage isLoading={page.isLoading} header={<ShellPageHead title="Apps" actions={actions} />}>
      <VStack align="stretch" spacing="xl">
        {page.hostingReason && <Alert intent="info">{page.hostingReason}</Alert>}
        <AppsBeingBuilt workspaceId={page.workspaceId} beingBuilt={page.beingBuilt} />
        <UploadedApps categories={page.categories} hasApps={page.hasApps} query={page.query} actions={page.actions} />
      </VStack>
      {page.installer.isOpen && <AppInstaller workspaceId={page.workspaceId} onClose={page.installer.onClose} />}
      {page.builder.isOpen && <BuildAppDialog workspaceId={page.workspaceId} onClose={page.builder.onClose} />}
    </ShellPage>
  )
}
