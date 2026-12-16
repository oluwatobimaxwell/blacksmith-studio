import type { RouteObject } from 'react-router-dom'
import { InstanceSetupRoute } from './instance-setup-route'

/** Pages only the probe has: screens reached outside the app's routes, drawn for the website. */
export const PROBE_ROUTES: RouteObject[] = [{ path: '/probe/instance-setup', element: <InstanceSetupRoute /> }]
