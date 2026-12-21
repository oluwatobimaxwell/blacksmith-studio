import { Page } from '@blacksmith/ui-kit'
import { AppCardMenu, AppDetailBody, AppNotFound } from './components'
import { useAppDetailPage } from './hooks'

/** One app, in the Apps modal: who made it, what it does and looks like, the tools and skills it adds, what it may
 *  reach, its versions, and its information. It can be suspended, resumed or removed. */
export default function AppDetailPage() {
  const { app, isLoading, actions, toList, canUpload } = useAppDetailPage()
  return (
    <Page size="md" isLoading={isLoading}>
      {app ? (
        <AppDetailBody
          app={app}
          canUpload={canUpload}
          actions={
            <AppCardMenu label={app.name} outside={app.outside} actions={actions} onRemoved={toList} isProminent />
          }
        />
      ) : (
        <AppNotFound />
      )}
    </Page>
  )
}
