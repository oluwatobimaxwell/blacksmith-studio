import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const DeveloperSignInPage = lazy(() => import('./developer-sign-in'))

export const developerSignInRoutes: RouteObject[] = [{ path: Path.DeveloperSignIn, element: <DeveloperSignInPage /> }]
