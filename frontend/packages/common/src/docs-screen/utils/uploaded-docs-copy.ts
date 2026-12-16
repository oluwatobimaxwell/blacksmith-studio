import pluralize from 'pluralize'

/** The toast once files are in: how many docs they made. */
export function uploadedDocsTitle(count: number, doc: string): string {
  return `Added ${pluralize(doc, count, true)}`
}
