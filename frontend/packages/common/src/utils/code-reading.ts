import { FileText, FolderTree, MessageSquareCode, Search, type LucideIcon } from 'lucide-react'
import type { ContentBlock } from '@blacksmith/ui-kit'

/** A teammate reading the project's code in a chat: what it did, to what, and the kind of step. */
export interface CodeReadingStep {
  action: string
  target: string
  kind: 'file' | 'search' | 'folder' | 'question'
}

/** Each kind of step's mark. */
export const CODE_READING_ICONS: Record<CodeReadingStep['kind'], LucideIcon> = {
  file: FileText,
  search: Search,
  folder: FolderTree,
  question: MessageSquareCode,
}

const STEPS: Record<string, { action: string; kind: CodeReadingStep['kind']; argument: string }> = {
  read_file: { action: 'Read', kind: 'file', argument: 'path' },
  grep_files: { action: 'Searched for', kind: 'search', argument: 'pattern' },
  list_dir: { action: 'Listed', kind: 'folder', argument: 'path' },
  view_tree: { action: 'Looked over', kind: 'folder', argument: 'path' },
  ask_codebase: { action: 'Asked about', kind: 'question', argument: 'question' },
}

/** The code-reading step a tool call is, or null for any other block. A folder named by no path is the whole project. */
export function codeReadingStep(block: ContentBlock): CodeReadingStep | null {
  if (block.type !== 'tool_use') return null
  const step = STEPS[block.name]
  if (!step) return null
  const given = block.input[step.argument]
  const target = typeof given === 'string' && given.trim() && given.trim() !== '.' ? given.trim() : 'the project'
  return { action: step.action, target, kind: step.kind }
}
