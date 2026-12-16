import { lazy, Suspense } from 'react'
import { SourcePlaceholder } from './components/source-placeholder'
import type { SourceDiffProps } from './source-diff-props'

const MonacoSourceDiff = lazy(() => import('./components/monaco-source-diff'))

/** Two versions of a file side by side, read-only, in Monaco's diff view. Fetched on demand, as `SourceEditor` is. */
export function SourceDiff(props: SourceDiffProps) {
  return (
    <Suspense fallback={<SourcePlaceholder value={props.modified} language={props.language} />}>
      <MonacoSourceDiff {...props} />
    </Suspense>
  )
}
