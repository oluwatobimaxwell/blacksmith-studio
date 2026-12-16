import { DocFile } from '@blacksmith/common/docs-screen'
import type { ArtifactViewProps } from '../utils/artifact-views'

/** An uploaded file, edge to edge, its name already on the header. */
export function FileView({ doc }: ArtifactViewProps) {
  return <DocFile doc={doc} isFilling />
}
