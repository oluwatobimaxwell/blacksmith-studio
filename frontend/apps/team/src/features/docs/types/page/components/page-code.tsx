import { SourceEditor } from '@blacksmith/ui-kit'
import type { PageEditorState } from '../hooks/use-page-editor'

/** The page's HTML to change, the whole height of the view, with room at its foot for the floating bar. */
export function PageCode({ page }: { page: PageEditorState }) {
  return (
    <SourceEditor
      value={page.draft.html}
      onChange={(html) => page.change({ html })}
      language="html"
      path="page.html"
      pb="72px"
    />
  )
}
