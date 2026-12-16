import { Outlet, useParams } from 'react-router-dom'
import { PAGE_SIZE_MAX_W, SettingsPageWidth } from '@blacksmith/ui-kit'
import { SectionGuard } from './components/section-guard'
import { useSectionAccess } from './hooks/use-section-access'

/** The project's settings as a rail page: the section open on a page's measure, its save bar the whole width at the
 *  foot, and the sections in the inner sidebar the frame draws beside it. */
export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const access = useSectionAccess(projectId)

  if (!projectId) return null

  return (
    <SettingsPageWidth.Provider value={PAGE_SIZE_MAX_W.md}>
      <SectionGuard access={access}>
        <Outlet />
      </SectionGuard>
    </SettingsPageWidth.Provider>
  )
}
