import { HStack } from '@chakra-ui/react'
import { Page } from '@blacksmith/ui-kit'
import { PublishAppButton } from '@/features/app-builder'
import { AppCardMenu, AppDetailBody, AppNotFound } from './components'
import { useAppDetailPage } from './hooks'

/** One app, in the Apps modal: who made it, what it does and looks like, the tools and skills it adds, what it may
 *  reach, its versions, and its information. It can be suspended, resumed or removed, and published again when the
 *  workspace built it in Studio. */
export default function AppDetailPage() {
  const { workspaceId, app, isLoading, actions, toList, canUpload } = useAppDetailPage()
  return (
    <Page size="md" isLoading={isLoading}>
      {app ? (
        <AppDetailBody
          app={app}
          canUpload={canUpload}
          actions={
            <HStack spacing="sm">
              {canUpload && app.ownAppId && (
                <PublishAppButton workspaceId={workspaceId} app={{ id: app.ownAppId, name: app.name }} />
              )}
              <AppCardMenu label={app.name} outside={app.outside} actions={actions} onRemoved={toList} isProminent />
            </HStack>
          }
        />
      ) : (
        <AppNotFound />
      )}
    </Page>
  )
}
