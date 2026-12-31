import type { ComponentType, ReactNode } from 'react'
import { useStudio } from '../root/use-studio'
import { ScreenErrorBoundary } from './screen-error-boundary'
import type { ScreenErrorPageProps } from './screen-error-page-props'

interface Props {
  page: ComponentType<ScreenErrorPageProps>
  children: ReactNode
}

/** The error boundary round an app that is one component, telling Studio of what it catches. */
export function BoundaryForApp({ page, children }: Props) {
  const studio = useStudio()
  return (
    <ScreenErrorBoundary page={page} onError={(error) => studio.reportError(error)}>
      {children}
    </ScreenErrorBoundary>
  )
}
