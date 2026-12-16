import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { CreateProjectGate } from './components/create-project-gate'

const SetupPage = lazy(() => import('./setup'))

// `hideRail` drops the workspace shell so the wizard owns the whole
// viewport. Creating a project is a flow, not a place: the rail offers
// ten ways out of a screen whose whole job is one way through.
const CHROME = { hideRail: true }

export const setupRoutes: RouteObject[] = [
  {
    path: Path.Setup,
    element: (
      <CreateProjectGate>
        <SetupPage />
      </CreateProjectGate>
    ),
    handle: CHROME,
  },
  {
    // Where a project left half-set-up resumes. The same wizard, which
    // reads the id and opens on the work that is still outstanding:
    // there used to be a second page here with its own accordion, so
    // the half of setup that runs after the project row exists looked
    // like a different product from the half that runs before it.
    path: Path.ProjectSetup,
    element: <SetupPage />,
    handle: CHROME,
  },
]
