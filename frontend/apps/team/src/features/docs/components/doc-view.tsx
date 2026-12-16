import { Alert } from '@blacksmith/ui-kit'
import { DocDetail } from '@blacksmith/common/docs-screen'
import type { ArtifactViewProps } from '../utils/artifact-views'
import { DocColumn } from './doc-column'

/** Written words in a reading column, under their title. Any type with no view of its own reads as its text here. */
export function DocView({ doc, errorMessage }: ArtifactViewProps) {
  return (
    <DocColumn>
      {errorMessage && (
        <Alert intent="danger" mb="lg">
          {errorMessage}
        </Alert>
      )}
      <DocDetail doc={doc} showMeta={false} />
    </DocColumn>
  )
}
