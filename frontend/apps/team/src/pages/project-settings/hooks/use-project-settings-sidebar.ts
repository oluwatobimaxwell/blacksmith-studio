import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useBuildPath } from '@/router/use-build-path'
import { innerSidebarGroups } from '@/shared/components/studio-frame'
import { availableSections } from '../utils/settings-sections'
import { settingsSidebarLinks } from '../utils/settings-sidebar'
import type { SectionAccess } from '../utils/section-access'

/** The settings' inner sidebar: the sections this project shows, grouped, the open one marked. */
export function useProjectSettingsSidebar(access: SectionAccess | undefined) {
  const p = useBuildPath()
  const { pathname } = useLocation()
  return useMemo(
    () =>
      innerSidebarGroups(
        access ? settingsSidebarLinks(availableSections(access), (section) => p.build(section.path)) : [],
        pathname,
      ),
    [access, pathname, p],
  )
}
