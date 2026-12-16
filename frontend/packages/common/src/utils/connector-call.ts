import { parseStepRecord, stepText } from './step-record'

/** A call the teammate made to one of the workspace's connectors, as its step keeps it. */
export interface ConnectorCall {
  /** The connector's name and the built-in service it was made from, for its logo, as they were when it was called. */
  name: string
  catalogueKey: string
  tool: string
  /** What the call was about: a repository, a query, an issue. Empty when it took nothing worth naming. */
  detail: string
}

/** The call kept on a `connector` step, or null when the line is not one. */
export function parseConnectorCall(line: string): ConnectorCall | null {
  const call = parseStepRecord(line)
  const name = stepText(call?.name)
  const tool = stepText(call?.tool)
  if (!name || !tool) return null
  return { name, catalogueKey: stepText(call?.catalogue_key), tool, detail: stepText(call?.detail) }
}

/** The call as words: the service, then its tool as a phrase, so `read_wiki_structure` on DeepWiki reads
 *  "DeepWiki · read wiki structure". */
export function connectorCallText(call: Pick<ConnectorCall, 'name' | 'tool'>): string {
  return `${call.name} · ${call.tool.replace(/[_-]+/g, ' ').trim()}`
}
