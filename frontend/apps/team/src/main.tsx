// Must stay first. The router is built at module scope in
// `@/router`, and Sentry's tracing has to be installed before that
// happens — imports run before any statement in this file, so this
// is the only place the ordering can be expressed.
import '@/shared/observability/boot'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@blacksmith/ui-kit/fonts.css'
import { App } from './app'
import { router } from '@/router'
import { captureAttribution } from '@blacksmith/common/attribution'
import { hasMeasurement, startMeasurement } from '@/shared/measurement'
import '@/styles/globals.css'
import { installOneAgent } from '@/api/one-agent/install-one-agent'

// Before render, outside the tree: the router notifies the page
// views, so no component has to remember to, and StrictMode's double
// mount cannot double-count anything. Nothing is sent until the
// visitor has consented; `startMeasurement` watches for that.
startMeasurement(router)
// Where this visitor came from, if they landed here rather than on the
// marketing site, kept until they register. A build with nowhere to
// report, as a self-hosted Studio's, keeps no such note.
if (hasMeasurement()) captureAttribution()
// Before the first request: every agent the backend names reads as the one agent.
installOneAgent()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
