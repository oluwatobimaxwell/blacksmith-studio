import type { ProjectDocument } from '@blacksmith/api'
import { docRef } from '@blacksmith/common/docs-screen'
import { docKey } from './artifact-key'
import type { ChatArtifact } from './handed-artifacts'

/** The artifacts the chat's teammate wrote or changed, each opened by its key. */
export function writtenArtifacts(
  docs: readonly ProjectDocument[],
  hrefOf: (doc: Pick<ProjectDocument, 'id'>) => string,
): ChatArtifact[] {
  return docs.map((doc) => ({ doc: docRef(doc, hrefOf(doc)), key: docKey(doc.id), artifact: doc }))
}

/** The artifacts handed to the chat that it did not write as well: each is listed once, with those written. */
export function handedOnly(handed: readonly ChatArtifact[], written: readonly ChatArtifact[]): ChatArtifact[] {
  const keys = new Set(written.map((each) => each.key))
  return handed.filter((each) => each.key === null || !keys.has(each.key))
}
