import { Briefcase } from 'lucide-react'
import { ProjectSection } from '../../components/project-section'
import { WorkspaceEditor } from './components/workspace-editor'
import { WorkspaceViewer } from './components/workspace-viewer'
import { WORKSPACE_DESCRIPTION } from './utils/copy'

/** The editor for whoever may manage the project, or the viewer for everyone else. */
export default function WorkspaceSection() {
  return (
    <ProjectSection title="Workspace" description={WORKSPACE_DESCRIPTION} icon={Briefcase}>
      {(project) =>
        project.can_manage ? <WorkspaceEditor project={project} /> : <WorkspaceViewer project={project} />
      }
    </ProjectSection>
  )
}
