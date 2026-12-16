import { Workflow } from 'lucide-react'
import { ProjectSection } from '../../components/project-section'
import { WorkEditor, WorkViewer } from './components'
import { WORK_DESCRIPTION } from './utils'

/** The editor for whoever may manage the project, or a member's read-only view. */
export default function WorkSection() {
  return (
    <ProjectSection title="Work" description={WORK_DESCRIPTION} icon={Workflow}>
      {(project) => (project.can_manage ? <WorkEditor project={project} /> : <WorkViewer project={project} />)}
    </ProjectSection>
  )
}
