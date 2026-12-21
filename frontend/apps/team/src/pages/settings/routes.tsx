import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { FirstSectionRedirect } from '@/shared/components/first-section-redirect'
import { Path } from '@/router/paths'

const SettingsPage = lazy(() => import('./settings'))
const AccountSection = lazy(() => import('./sections/account-section'))
const AppearanceSection = lazy(() => import('./sections/appearance-section'))
const DangerSection = lazy(() => import('./sections/danger-section'))
const IntegrationsSection = lazy(() => import('./sections/integrations-section'))
const SecuritySection = lazy(() => import('./sections/security-section'))
const NotificationsSection = lazy(() =>
  import('@blacksmith/common/settings/notifications').then((m) => ({ default: m.NotificationsSection })),
)

export const settingsRoutes: RouteObject[] = [
  {
    path: Path.Settings,
    element: <SettingsPage />,
    children: [
      { index: true, element: <FirstSectionRedirect to="account" /> },
      { path: 'account', element: <AccountSection /> },
      { path: 'security', element: <SecuritySection /> },
      { path: 'notifications', element: <NotificationsSection /> },
      { path: 'appearance', element: <AppearanceSection /> },
      { path: 'integrations', element: <IntegrationsSection /> },
      { path: 'danger', element: <DangerSection /> },
    ],
  },
]
