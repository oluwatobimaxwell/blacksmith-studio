/** Where an advisory id is read in full, on OSV's own site. */
export function osvLink(id: string): string {
  return `https://osv.dev/vulnerability/${encodeURIComponent(id)}`
}
