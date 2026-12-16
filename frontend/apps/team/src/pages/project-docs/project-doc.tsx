import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { ProjectDocView } from './components'

/** An artifact opened beside the sidebar, and the studio panel: the agent's chat. The artifact is read inside the
 *  panel, so its saves redraw it alone, never the chat. */
export default function ProjectDocPage() {
  return (
    <StudioPanel kind={AGENT_CHAT}>
      <ProjectDocView />
    </StudioPanel>
  )
}
