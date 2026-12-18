import { createElement, type ReactElement } from 'react'
import type { AppInstallation } from '@blacksmith/api'
import { ARTIFACT_TYPE_APPS, ArtifactTypeIcon } from '@blacksmith/common/docs-screen'
import { BUILT_IN_APPS } from '@/features/studio/apps/manifests'
import { appIcon, outsideAppIcon } from '@/features/studio/apps/utils/app-icon'

/** One installed app, as the Apps page lists it. */
export interface AppRow {
  key: string
  label: string
  hint: string
  icon: ReactElement | null
  isBuiltIn: boolean
  /** An app the workspace added: its installation, the version it runs, and how it stands; none for a built-in. */
  outside?: { installationId: string; version: string; isReviewed: boolean; isSuspended: boolean }
}

/** The workspace's apps by kind, each kind in its own order: the studio's tabs, the artifact types, then any other. */
export function appRows(installations: readonly AppInstallation[]) {
  const installed = new Map(installations.map((each) => [each.app, each]))
  const pick = (key: string, row: Omit<AppRow, 'key' | 'isBuiltIn'>): AppRow[] => {
    const installation = installed.get(key)
    return installation ? [{ key, isBuiltIn: installation.built_in !== null, ...row }] : []
  }
  const tabs = BUILT_IN_APPS.flatMap(({ id, group }) =>
    pick(id, { label: group.label, hint: group.hint, icon: appIcon(group.icon) }),
  )
  const artifactTypes = ARTIFACT_TYPE_APPS.flatMap(({ id, adds: { artifactType } }) =>
    pick(id, {
      label: artifactType.label,
      hint: artifactType.make?.hint ?? 'Not available yet',
      icon: createElement(ArtifactTypeIcon, { type: artifactType.key, size: 15 }),
    }),
  )
  const others = installations.flatMap(({ id, app, outside, status }): AppRow[] =>
    outside
      ? [
          {
            key: app,
            label: outside.name,
            hint: outside.group.hint,
            icon: outsideAppIcon(outside.group.icon),
            isBuiltIn: false,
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
  return { tabs, artifactTypes, others }
}
