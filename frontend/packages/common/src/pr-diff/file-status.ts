export interface FileStatusMeta {
  /** A word for it beside a diff, or null where saying it adds nothing: a modified file is the default. */
  label: string | null
  /** One letter for a list: A, M, D or R. */
  letter: string
  color: string
}

const MODIFIED: FileStatusMeta = { label: null, letter: 'M', color: 'warning' }

const STATUSES: Record<string, FileStatusMeta> = {
  added: { label: 'New', letter: 'A', color: 'success' },
  removed: { label: 'Deleted', letter: 'D', color: 'danger' },
  renamed: { label: 'Renamed', letter: 'R', color: 'accent.text' },
  modified: MODIFIED,
}

/** How a changed file's status reads, as GitHub names it; an unknown one reads as modified. */
export function fileStatusMeta(status: string): FileStatusMeta {
  return STATUSES[status] ?? MODIFIED
}
