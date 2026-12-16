import { Users } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { ProjectSection } from '../../components/project-section'
import { MembersContent } from './components/members-content'

export default function MembersSection() {
  const { workspaceId } = useParams<{ workspaceId: string }>()

  return (
    <ProjectSection title="Members" description="The people on this project." icon={Users}>
      {(project) => <MembersContent project={project} workspaceId={workspaceId ?? ''} />}
    </ProjectSection>
  )
}
