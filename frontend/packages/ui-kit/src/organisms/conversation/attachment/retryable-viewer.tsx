import { Fragment, useState, type ReactNode } from 'react'
import { ViewerRetry } from './viewer-retry'

/** A file viewer that can be tried again: trying again mounts it afresh, so it fetches and reads the file anew. */
export function RetryableViewer({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0)
  return (
    <ViewerRetry.Provider value={() => setAttempt((count) => count + 1)}>
      <Fragment key={attempt}>{children}</Fragment>
    </ViewerRetry.Provider>
  )
}
