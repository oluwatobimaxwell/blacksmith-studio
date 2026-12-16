import type { BlockNoteEditor } from '@blocknote/core'

/** A BlockNote editor of any schema, as the kit's editor hooks and helpers take it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyBlockEditor = BlockNoteEditor<any, any, any>
