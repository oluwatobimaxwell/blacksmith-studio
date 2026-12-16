import { SlidersHorizontal } from 'lucide-react'
import { ProjectSection } from '../../components/project-section'
import { GeneralCards } from './components/general-cards'
import { GENERAL_DESCRIPTION } from './utils/copy'

/** The project's name and details; whoever may manage it can change them. */
export default function GeneralSection() {
  return (
    <ProjectSection title="General" description={GENERAL_DESCRIPTION} icon={SlidersHorizontal}>
      {(project) => <GeneralCards project={project} canEditProject={project.can_manage} />}
    </ProjectSection>
  )
}
