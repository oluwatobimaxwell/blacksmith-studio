import { HStack } from '@chakra-ui/react'
import { ShellPage } from '@blacksmith/common/shell-page'
import { PublishAppButton } from '@/features/app-builder'
import { AppCardMenu, AppDetailBody, AppDetailHeading, AppNotFound } from './components'
import { useAppDetailPage } from './hooks'

/** One app, as a page beside the sidebar under the way back to Apps: who made it, what it does and looks like, the tools and skills it adds, what it may
 *  reach, its versions, and its information. It can be suspended, resumed or removed, and published again when the
 *  workspace built it in Studio. */
export default function AppDetailPage() {
  const { workspaceId, app, isLoading, actions, toList, canUpload } = useAppDetailPage()
  return (
    <ShellPage isLoading={isLoading} header={app && <AppDetailHeading name={app.name} onBack={toList} />}>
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
    </ShellPage>
  )
}
