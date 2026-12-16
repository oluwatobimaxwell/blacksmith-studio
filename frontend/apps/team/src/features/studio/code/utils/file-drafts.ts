/** A file being edited: what it said when editing started or was last saved, its sha256 then, the text now, the line
 *  editing started at, and, when a save found the machine's copy had moved on, that copy's sha256. */
export interface FileDraft {
  original: string
  openedSha: string
  text: string
  startLine: number
  conflictSha?: string
}
