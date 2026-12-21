import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { ShellPage } from '@blacksmith/common/shell-page'
import { OrgSectionGate } from '@/pages/org'

/** Apps beside the sidebar, its list and each app's page, there at once while the reader's access is checked. */
export default function AppsLayout() {
  return (
    <OrgSectionGate slug="apps">
      <Suspense fallback={<ShellPage isLoading />}>
        <Outlet />
      </Suspense>
    </OrgSectionGate>
  )
}
