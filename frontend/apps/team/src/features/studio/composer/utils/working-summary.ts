import pluralize from 'pluralize'

/** The tickets a chat works now, as a short phrase: two by code, then how many more. */
export function workingSummary(codes: readonly string[]): string {
  if (codes.length <= 2) return codes.join(' and ')
  return `${codes.slice(0, 2).join(', ')} and ${pluralize('other', codes.length - 2, true)}`
}
