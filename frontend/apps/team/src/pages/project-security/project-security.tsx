import { useParams } from 'react-router-dom'
import { SECURITY_CHAT, StudioPanel } from '@/features/studio-panel'
import { SecurityCenter } from './components'

/** The security center, with the security teammate's chat beside it for whoever manages the project: the teammate
 *  reads what the scans found, or the threats dragged onto it, fixes them on a branch of its own, checks nothing broke
 *  and opens a pull request. */
export default function ProjectSecurityPage() {
  const { projectId = '' } = useParams<{ projectId: string }>()
  return (
    <StudioPanel kind={SECURITY_CHAT}>
      <SecurityCenter projectId={projectId} />
    </StudioPanel>
  )
}
