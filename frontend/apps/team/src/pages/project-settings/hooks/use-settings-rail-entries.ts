import { useMemo } from 'react'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { availableSections } from '../utils/settings-sections'
import { settingsRailEntries } from '../utils/settings-rail-entries'
import type { SectionAccess } from '../utils/section-access'

/** The settings list's entries: the sections this project shows, for the reader. */
export function useSettingsRailEntries(access: SectionAccess | undefined) {
  const p = useBuildPath()
  return useMemo(
    () => (access ? settingsRailEntries(availableSections(access), (section) => p.build(section.path)) : []),
    [access, p],
  )
}
