/** What the composer's `+` menu shows: its list, or one of the pickers opened from it. */
export type PlusView =
  'root' | 'upload' | 'files' | 'tickets' | 'artifacts' | 'mention' | 'review' | 'actions' | 'style'

/** What typed at the start of a word opens the `+` menu on: the files, or everything a message can point at. */
export const TYPED_VIEWS: readonly (readonly [string, PlusView])[] = [
  ['\\', 'files'],
  ['@', 'mention'],
]
