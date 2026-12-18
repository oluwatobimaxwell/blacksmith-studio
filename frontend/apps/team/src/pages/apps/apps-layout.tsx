import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Page } from '@blacksmith/ui-kit'
import { OrgSectionGate } from '@/pages/org'
import { PageModal } from '@/shared/components/page-modal'
import { AppDetailHeading } from './components'
import { useAppsOverlay } from './hooks'

/** The full-screen modal Apps opens in, there at once while the reader's access is checked inside it. It stays open
 *  while the list and the apps' pages change inside it, so moving between them swaps the page, not the modal. */
export default function AppsLayout() {
  const overlay = useAppsOverlay()
  const heading =
    overlay.appName === null ? undefined : <AppDetailHeading name={overlay.appName} onBack={overlay.toList} />
  return (
    <PageModal title={overlay.title} heading={heading} onClose={overlay.close}>
      <OrgSectionGate slug="apps">
        <Suspense fallback={<Page size="md" isLoading />}>
          <Outlet />
        </Suspense>
      </OrgSectionGate>
    </PageModal>
  )
}
