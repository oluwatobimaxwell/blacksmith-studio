import type { ProjectDocument } from '@blacksmith/api'
import type { MessageDoc } from '@blacksmith/common/docs-screen'
import { artifactKeyOf } from './artifact-key'

/** An artifact of the chat's, handed to it or written in it, the key it opens by in the tab (null for one no longer
 *  there), and the project's record of it where that is known, which shows its type. */
export interface ChatArtifact {
  doc: MessageDoc
  key: string | null
  artifact?: ProjectDocument
}

/** The artifacts handed to the chat, each with the key it opens by while it is among the project's artifacts
 *  (`listed`, by key) as read now, or always where that list is not read. */
export function handedArtifacts(
  docs: readonly MessageDoc[],
  listed?: ReadonlyMap<string, ProjectDocument>,
): ChatArtifact[] {
  return docs.map((doc) => {
    const key = artifactKeyOf(doc)
    if (!key || !listed) return { doc, key }
    const artifact = listed.get(key)
    return artifact ? { doc, key, artifact } : { doc, key: null }
  })
}
