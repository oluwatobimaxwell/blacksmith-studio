import { matchPath } from 'react-router-dom'
import { Path } from '@/router/paths'

/** An artifact open in the Artifacts tab, by id. */
export type OpenedArtifact = { kind: 'doc'; id: string }

export const docKey = (id: string) => `doc:${id}`

/** The artifact a key names; null for none. */
export function readArtifactKey(key: string): OpenedArtifact | null {
  if (key.startsWith('doc:')) return { kind: 'doc', id: key.slice('doc:'.length) }
  return null
}

/** The id of an artifact named in the chat: the one its page's address holds; empty for an address that is no
 *  artifact's. */
export function artifactIdOf(doc: { to?: string }): string {
  return (doc.to ? matchPath(Path.ProjectDocDetail, doc.to)?.params.docId : undefined) ?? ''
}

/** The key an artifact named in the chat opens by; null for an address that is no artifact's. */
export function artifactKeyOf(doc: { to?: string }): string | null {
  const docId = artifactIdOf(doc)
  return docId ? docKey(docId) : null
}
