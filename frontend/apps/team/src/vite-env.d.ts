/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GA4 measurement id. Unset in dev on purpose: events log to the
   *  console instead of teaching the property what our laptops do. */
  readonly VITE_GA_MEASUREMENT_ID?: string
  /** Sentry DSN. Unset means the SDK is never started, which is what
   *  dev and CI want. See `shared/observability/wire.ts`. */
  readonly VITE_SENTRY_DSN?: string
  /** Which deployment errors are filed under. Defaults to production. */
  readonly VITE_SENTRY_ENVIRONMENT?: string
  /** Share of sessions traced for performance. Errors always report. */
  readonly VITE_SENTRY_TRACES_SAMPLE_RATE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** The commit this bundle was built from, injected by `vite.config.ts`.
 *  Empty string in a local build, where there is no commit to name. */
declare const __APP_RELEASE__: string
