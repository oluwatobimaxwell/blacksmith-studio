import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const GithubCallbackPage = lazy(() => import('./github-callback'))

export const githubCallbackRoutes: RouteObject[] = [{ path: Path.GithubCallback, element: <GithubCallbackPage /> }]
