import type { ChatWorkArea } from '../../chat-work/utils/chat-work'
import { countSummary } from '../../chat-work/utils/count-summary'
import { DocMark } from '@blacksmith/common/docs-screen'
import { artifactIcon } from './artifact-icon'
import type { ChatArtifact } from './handed-artifacts'

const itemOf =
  (meta: string, open: ((key: string) => void) | null) =>
  ({ doc, key, artifact }: ChatArtifact) => {
    const Icon = artifactIcon(doc)
    const icon = artifact ? <DocMark doc={artifact} size="xs" /> : <Icon size={15} />
    return {
      key: `${meta}:${key ?? doc.title}`,
      icon,
      label: doc.title,
      meta,
      open: key && open ? () => open(key) : undefined,
    }
  }

/** The chat's artifacts as a section of its details: those its teammate wrote or changed, then those handed to it. */
export function artifactsWork(
  written: readonly ChatArtifact[],
  handed: readonly ChatArtifact[],
  open: ((key: string) => void) | null,
): ChatWorkArea {
  return {
    id: 'artifacts',
    label: 'Artifacts',
    summary: countSummary([[written.length + handed.length, 'artifact']]),
    items: [...written.map(itemOf('Written', open)), ...handed.map(itemOf('Added', open))],
  }
}
