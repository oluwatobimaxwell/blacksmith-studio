/** A file or folder pointed at, dragged in from a code tree. */
export interface PathReference {
  kind: 'path'
  path: string
  isFolder: boolean
}

/** A run of lines picked in the code, with what was said about them. */
export interface LinesReference {
  kind: 'lines'
  path: string
  /** `old` for lines as they were before the change: removed lines live there. */
  side: 'old' | 'new'
  start: number
  end: number
  code: string
  note: string
}

/** What a message to the teammate can point at in the code. */
export type CodeReference = PathReference | LinesReference

/** Lines picked anywhere in the studio, before anything is said about them. */
export type LinePick = Omit<LinesReference, 'kind' | 'note'>
