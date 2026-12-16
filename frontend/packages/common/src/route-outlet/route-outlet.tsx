import { Suspense, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { PageSkeleton } from '@blacksmith/ui-kit'

/** The routed page, with a placeholder while its code loads. Pages load on
 *  demand, and the frame around them stays up while one does. */
export function RouteOutlet({ fallback = <PageSkeleton /> }: { fallback?: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <Outlet />
    </Suspense>
  )
}
