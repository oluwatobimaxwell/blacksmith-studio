import { lazy, Suspense } from 'react'
import { SourcePlaceholder } from './components/source-placeholder'
import { loadSourceEditor } from './load-source-editor'
import type { SourceEditorProps } from './source-editor-props'

const MonacoSourceEditor = lazy(loadSourceEditor)

/**
 * A whole file to edit, in Monaco: VS Code's own editor, with its find and replace, multiple cursors and folding, in
 * the kit's colours and type. `CodeViewer` stays the way to show code, and `CodeEditor` the way to type a snippet.
 *
 * Monaco is a few megabytes, so it is fetched the first time one opens, or earlier with `preloadSourceEditor`, and
 * never by a page that has none. Until it is up, the file's text stands where it will be.
 */
export function SourceEditor(props: SourceEditorProps) {
  return (
    <Suspense fallback={<SourcePlaceholder value={props.value} language={props.language} />}>
      <MonacoSourceEditor {...props} />
    </Suspense>
  )
}
