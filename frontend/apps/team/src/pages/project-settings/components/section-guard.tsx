import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { sectionAt } from '../utils/settings-sections'
import type { SectionAccess } from '../utils/section-access'

/** Keeps a section's URL as closed as its rail entry: a section this
 *  project doesn't show sends the visitor to General. */
export function SectionGuard({ access, children }: { access: SectionAccess | undefined; children: ReactNode }) {
  const { pathname } = useLocation()
  const p = useBuildPath()
  const section = sectionAt(pathname)

  if (access && section?.isAvailable && !section.isAvailable(access)) {
    return <Navigate to={p.build(Path.ProjectSettingsGeneral)} replace />
  }
  return <>{children}</>
}
