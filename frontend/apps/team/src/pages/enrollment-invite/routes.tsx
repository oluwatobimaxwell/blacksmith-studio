import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const EnrollmentInvitePage = lazy(() => import('./enrollment-invite'))

export const enrollmentInviteRoutes: RouteObject[] = [
  { path: Path.EnrollmentInvite, element: <EnrollmentInvitePage /> },
]
