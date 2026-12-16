import type { DocRef } from './doc-drag'

/** A doc a message is about, as read back from it: where it opens is absent on messages from before it was written. */
export interface MessageDoc {
  title: string
  path?: string
  to?: string
  /** Its type, on messages written since it was named. */
  format?: string
}

const ONE = 'About this doc:'
const SEVERAL = 'About these docs:'
const DOC_LINE = /^- "(.+)"(?:, (\S+) in the codebase)?(?:, a ([a-z_]+))? \((\S+)\)$/
const OLD_LINE = /^About the docs? (.+)\.$/
const OLD_DOC = /"([^"]+)"(?: \((\S+) in the codebase\))?/g

const docLine = (doc: DocRef) => `- "${doc.title}"${doc.format ? `, a ${doc.format}` : ''} (${doc.to})`

/** A message to the teammate about docs dropped on the chat: what the person wrote, then each doc by title, type and
 *  where it opens, for the chat to show it as a card. Without docs, the words alone. Messages from before name a
 *  repository doc by its path too, which `docsInMessage` still reads. */
export function docsMessage(docs: readonly DocRef[], text: string): string {
  const said = text.trim()
  if (!docs.length) return said
  const block = [docs.length === 1 ? ONE : SEVERAL, ...docs.map(docLine)].join('\n')
  return [said, block].filter(Boolean).join('\n\n')
}

function readDoc(line: string): MessageDoc | null {
  const match = DOC_LINE.exec(line)
  if (!match) return null
  const [, title = '', path, format, to] = match
  return { title, to, ...(path ? { path } : {}), ...(format ? { format } : {}) }
}

function oldDocs(paragraph: string): MessageDoc[] {
  const named = OLD_LINE.exec(paragraph)?.[1]
  if (!named) return []
  return [...named.matchAll(OLD_DOC)].map(([, title = '', path]) => ({ title, ...(path ? { path } : {}) }))
}

/** The docs a message is about, as `docsMessage` writes them (or as it wrote them before, by title alone), and the
 *  words around them. A message about no doc comes back as it was. */
export function docsInMessage(text: string): { docs: MessageDoc[]; text: string } {
  const lines = text.split('\n')
  const start = lines.findIndex((line) => line === ONE || line === SEVERAL)
  if (start === -1) {
    const paragraphs = text.split('\n\n')
    const docs = oldDocs(paragraphs.at(-1)?.trim() ?? '')
    return docs.length ? { docs, text: paragraphs.slice(0, -1).join('\n\n').trim() } : { docs: [], text }
  }
  const docs: MessageDoc[] = []
  let end = start + 1
  for (let doc = readDoc(lines[end] ?? ''); doc; doc = readDoc(lines[end] ?? '')) {
    docs.push(doc)
    end += 1
  }
  if (!docs.length) return { docs: [], text }
  const rest = [...lines.slice(0, start), ...lines.slice(end)]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { docs, text: rest }
}
