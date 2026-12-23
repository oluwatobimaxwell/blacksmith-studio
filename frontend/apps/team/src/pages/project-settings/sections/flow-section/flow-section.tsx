import { Columns3 } from 'lucide-react'
import { ProjectSection } from '../../components/project-section'
import { FlowSettingsEditor } from './components'
import { FLOW_DESCRIPTION } from './utils'

/** A Flow project's own settings: how many tickets each stage holds. */
export default function FlowSection() {
  return (
    <ProjectSection title="Flow" description={FLOW_DESCRIPTION} icon={Columns3}>
      {(project) => <FlowSettingsEditor project={project} />}
    </ProjectSection>
  )
}
