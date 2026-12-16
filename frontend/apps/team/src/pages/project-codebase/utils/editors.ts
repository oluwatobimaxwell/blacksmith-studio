import { Code2 } from 'lucide-react'
import SiCursor from '@icons-pack/react-simple-icons/icons/SiCursor'
import SiJetbrains from '@icons-pack/react-simple-icons/icons/SiJetbrains'
import SiZedindustries from '@icons-pack/react-simple-icons/icons/SiZedindustries'
import type { ComponentType } from 'react'

export interface EditorSuggestion {
  name: string
  /** Where to get it, for somebody who has never installed one. */
  href: string
  icon: ComponentType<{ size?: number }>
}

/**
 * A few editors to open the project in.
 *
 * Suggestions, not requirements: the folder is a folder and any editor
 * opens it. They are here because "open it in your editor" assumes an
 * editor, and somebody on their first repository may not have one yet.
 *
 * VS Code leads because it is what most people mean by a code editor,
 * and it carries a plain glyph rather than its own mark: Simple Icons
 * dropped the Visual Studio Code logo over its trademark, and drawing
 * it ourselves would be taking the same liberty the icon set declined.
 */
export const EDITORS: EditorSuggestion[] = [
  { name: 'VS Code', href: 'https://code.visualstudio.com', icon: Code2 },
  { name: 'Cursor', href: 'https://cursor.com', icon: SiCursor },
  { name: 'JetBrains', href: 'https://www.jetbrains.com/ides', icon: SiJetbrains },
  { name: 'Zed', href: 'https://zed.dev', icon: SiZedindustries },
]
