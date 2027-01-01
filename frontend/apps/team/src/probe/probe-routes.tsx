import type { RouteObject } from 'react-router-dom'
import { AppScreenStatesRoute } from './app-screen-states-route'
import { StageWorkStatesRoute } from './stage-work-states-route'
import { MachineNoticesRoute } from './machine-notices-route'
import { InstanceSetupRoute } from './instance-setup-route'

/** Pages only the probe has: screens reached outside the app's routes, drawn for the website. */
export const PROBE_ROUTES: RouteObject[] = [
  { path: '/probe/instance-setup', element: <InstanceSetupRoute /> },
  { path: '/probe/app-screen', element: <AppScreenStatesRoute /> },
  { path: '/probe/stage-work', element: <StageWorkStatesRoute /> },
  { path: '/probe/machine-notices', element: <MachineNoticesRoute /> },
]
