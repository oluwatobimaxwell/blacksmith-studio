import type { BoxProps } from '@chakra-ui/react'
import type { CodeViewerLanguage } from '../code-viewer'

export interface SourceEditorProps extends Omit<BoxProps, 'onChange'> {
  value: string
  onChange?: (value: string) => void
  /** Defaults to plain text. */
  language?: CodeViewerLanguage
  /** The file's path. Keeps each file's undo history apart, and tells TypeScript a `.tsx` holds JSX. */
  path?: string
  /** ⌘S / Ctrl+S. */
  onSave?: () => void
  /** Lines to mark as changed, 1-based, as the viewer marks them. */
  markedLines?: ReadonlySet<number>
  /** A line to bring into view and mark, 1-based. */
  focusLine?: number
  /** Take the keyboard on opening, with the cursor at the start of this line, 1-based, scrolled into view; the first
   *  line when 0. Left out, the editor opens without focus. */
  startLine?: number
}
