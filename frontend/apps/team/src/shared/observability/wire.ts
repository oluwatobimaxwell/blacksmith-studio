/**
 * The wire to Sentry, and nothing else.
 *
 * One module owns the SDK so nothing above it imports `@sentry/react`
 * or knows the DSN exists. Same bargain as `shared/measurement/wire.ts`
 * makes for analytics, and gated the same way: a configured DSN *and*
 * a production build. A dev server does not report, because an error
 * on somebody's laptop is not an incident and a hot-reload loop would
 * bury the ones that are.
 *
 * `sendDefaultPii` stays off. The browser SDK's helpful version
 * attaches request bodies and the user's IP; this app is logged into
 * someone's work and their billing, so identity gets attached
 * deliberately in `identifyUser` or not at all.
 */

import * as Sentry from '@sentry/react'
import { useEffect } from 'react'
import { createRoutesFromChildren, matchRoutes, useLocation, useNavigationType } from 'react-router-dom'

const DSN = import.meta.env.VITE_SENTRY_DSN

/** Whether this build reports at all. Read by `router/index.tsx` too,
 *  which has to know before it builds the router. */
export function isReporting(): boolean {
  return Boolean(DSN) && import.meta.env.PROD
}

/**
 * Boot the SDK. Safe to call more than once; only the first call does
 * anything.
 *
 * Must run before the router is created, because the tracing
 * integration instruments navigation at router-construction time. That
 * is why `main.tsx` imports `./boot` on its first line rather than
 * calling this somewhere more obvious.
 */
let started = false

export function initErrorReporting(): void {
  if (started || !isReporting()) return
  started = true

  Sentry.init({
    dsn: DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || 'production',
    // Injected by `vite.config.ts` from the commit Vercel is building.
    // `undefined` rather than a placeholder: an invented release name
    // is worse than none, because it looks like it means something.
    release: __APP_RELEASE__ || undefined,
    integrations: [
      Sentry.reactRouterV7BrowserTracingIntegration({
        useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
    ],
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    sendDefaultPii: false,
  })
}

/**
 * Attach the signed-in account to everything reported from here on.
 *
 * Id only. An email address would make every event a record of who was
 * using the product and when, held by a third party, to answer a
 * question the id already answers.
 */
export function identifyUser(userId: string): void {
  if (!isReporting()) return
  Sentry.setUser({ id: userId })
}

/** Forget the account on sign-out, so the next person on this browser
 *  does not inherit it. */
export function forgetUser(): void {
  if (!isReporting()) return
  Sentry.setUser(null)
}
