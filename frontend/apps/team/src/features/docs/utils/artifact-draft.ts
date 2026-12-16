import type { DocumentFormatEnum, ProjectDocument } from '@blacksmith/api'

/** What an artifact's save sends, besides where it goes: its fields, and its type's content. A type that keeps a file
 *  gives the file's text to put in storage, only when it changed: the save then sends the upload as its content. */
export interface ArtifactSave {
  title: string
  summary: string
  body?: string
  content?: Record<string, unknown>
  fileText?: string
}

/** How one artifact type is edited as a draft: read from the saved one, compared, and saved. */
export interface ArtifactDraftCodec<D extends { title: string }> {
  format: DocumentFormatEnum
  empty: D
  /** A type that keeps a file in storage: the name its file is put there under. Its draft waits for the file. */
  file?: { name: string }
  /** The saved one as a draft; a type that keeps a file gets the file's text. */
  of: (doc: ProjectDocument | undefined, fileText?: string) => D
  same: (a: D, b: D) => boolean
  /** Whether a draft kept from before is one this type can open: one kept by another editor of the format is not. */
  fits?: (draft: unknown) => boolean
  /** A draft written since `base` laid over `server`, a newer saved version, so neither is lost. Without it, the draft
   *  is kept as it is and its save wins. */
  rebase?: (draft: D, base: D, server: D) => D
  /** What to send for the draft, against the saved one's draft. */
  toSave: (draft: D, saved: D | undefined) => ArtifactSave
}
