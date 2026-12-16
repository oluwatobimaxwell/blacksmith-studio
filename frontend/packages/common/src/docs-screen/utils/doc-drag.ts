import type { ProjectDocument } from '@blacksmith/api'

/** A doc picked up from a list to drop on a chat, under a type of its own so only a chat takes it. */
const MIME = 'application/x-blacksmith-doc'

/** A doc as a chat is handed it. */
export interface DocRef {
  /** The doc's id. */
  key: string
  title: string
  /** Where it opens. */
  to: string
  /** Its type, such as doc, page or whiteboard. */
  format?: string
}

export const docRef = (doc: Pick<ProjectDocument, 'id' | 'title' | 'format'>, to: string): DocRef => ({
  key: doc.id,
  title: doc.title,
  to,
  format: doc.format,
})

export function startDocDrag(dataTransfer: DataTransfer, doc: DocRef) {
  dataTransfer.setData(MIME, JSON.stringify(doc))
  dataTransfer.effectAllowed = 'copyLink'
}

/** Whether a drag carries a doc, told from its types: what it carries can only be read once it lands. */
export const carriesDoc = (types: readonly string[]) => types.includes(MIME)

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0

export function readDocDrag(dataTransfer: DataTransfer): DocRef | null {
  try {
    const doc = JSON.parse(dataTransfer.getData(MIME) || 'null')
    if (!doc || !isText(doc.key) || !isText(doc.title) || !isText(doc.to)) return null
    return { key: doc.key, title: doc.title, to: doc.to, ...(isText(doc.format) ? { format: doc.format } : {}) }
  } catch {
    return null
  }
}
