import type { ReactElement } from 'react'
import type { AppInstallation } from '@blacksmith/api'
import { outsideAppIcon } from '@/features/studio/apps/utils/app-icon'

/** An app the workspace uploaded, as the Apps page shows it: its name, what it is for, its icon and logo, its
 *  installation, the version it runs, and how it stands. */
export interface UploadedAppRow {
  key: string
  label: string
  hint: string
  icon: ReactElement
  logoUrl: string
  outside: { installationId: string; version: string; isReviewed: boolean; isSuspended: boolean }
}

/** The apps the workspace uploaded, as the Apps page shows them; what Studio comes with is not among them. */
export function uploadedAppRows(installations: readonly AppInstallation[]): UploadedAppRow[] {
  return installations.flatMap(({ id, app, outside, status }): UploadedAppRow[] =>
    outside
      ? [
          {
            key: app,
            label: outside.name,
            hint: outside.group.hint,
            icon: outsideAppIcon(outside.group.icon),
            logoUrl: outside.profile.logo_url,
            outside: {
              installationId: id,
              version: outside.version,
              isReviewed: outside.is_reviewed,
              isSuspended: status === 'suspended',
            },
          },
        ]
      : [],
  )
}
