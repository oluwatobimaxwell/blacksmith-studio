import { useParams } from 'react-router-dom'
import { useProjectSettingsSidebar } from '../hooks/use-project-settings-sidebar'
import { useSectionAccess } from '../hooks/use-section-access'
import { SettingsSidebar } from './settings-sidebar'

/** The project settings' inner sidebar, drawn by the page and by the rail: the sections the reader may open. */
export default function SettingsRailSidebar() {
  const { projectId } = useParams<{ projectId: string }>()
  const sections = useProjectSettingsSidebar(useSectionAccess(projectId))
  return <SettingsSidebar sections={sections} />
}
