/**
 * Side-effect module: starts error reporting on import.
 *
 * It exists so that `main.tsx` can put one import on its first line and
 * have Sentry live before anything else in the app is evaluated. The
 * router is built at module scope in `@/router`, and the tracing
 * integration has to be installed before that happens, so a plain
 * `initErrorReporting()` call in `main.tsx` would be too late: ES
 * imports are hoisted and run before any statement in the file.
 */

import { initErrorReporting } from './wire'

initErrorReporting()
