import { useDocsSidebar } from '../hooks'
import { DocsSidebar } from './docs-sidebar'

/** The Docs page's inner sidebar, drawn by the page and by the rail: none while the project has no docs. */
export default function DocsRailSidebar() {
  const { isEmpty, ...sidebar } = useDocsSidebar()
  return isEmpty ? null : <DocsSidebar {...sidebar} />
}
