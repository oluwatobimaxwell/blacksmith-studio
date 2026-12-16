import { Alert } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { useArtifactAsk } from '../hooks/use-artifact-ask'
import { artifactView } from '../utils/artifact-views'
import { DocColumn } from './doc-column'
import { ArtifactLoading } from './loading/artifact-loading'

interface Props {
  doc: ProjectDocument | undefined
  isLoading: boolean
  errorMessage: string | null
}

/** What fills the page under its header: the artifact in the view of its type, written in place, asking the agent
 *  from inside it; a quiet outline while it loads with its type not known yet, or why it could not be read. */
export function DocPageBody({ doc, isLoading, errorMessage }: Props) {
  const onAskAgent = useArtifactAsk(doc)
  if (doc) {
    const View = artifactView(doc)
    return <View doc={doc} errorMessage={errorMessage} onAskAgent={onAskAgent} />
  }
  if (isLoading) return <ArtifactLoading />
  return (
    <DocColumn>
      {errorMessage && (
        <Alert intent="danger" mb="lg">
          {errorMessage}
        </Alert>
      )}
    </DocColumn>
  )
}
