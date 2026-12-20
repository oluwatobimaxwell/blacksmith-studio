import { LayoutGrid } from 'lucide-react'
import type { SessionApp } from '@blacksmith/api'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import { CodebaseTree } from '@blacksmith/common/codebase-explorer'
import { CodeTreeHeading } from './code-tree-heading'

interface Props {
  app: SessionApp
  source: CodebaseSource
  /** The file open in this app, for the tree to mark; null when the open file is another's. */
  activePath: string | null
  onOpenFile: (path: string) => void
}

/** One Studio app the chat works on, as its latest save has it, under its name. */
export function AppCodeTree({ app, source, activePath, onOpenFile }: Props) {
  return (
    <>
      <CodeTreeHeading icon={<LayoutGrid size={12} aria-hidden />}>{app.name}</CodeTreeHeading>
      <CodebaseTree source={source} activePath={activePath} onOpenFile={onOpenFile} />
    </>
  )
}
