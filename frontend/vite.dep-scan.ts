/**
 * What Vite crawls for dependencies before the first request: every
 * page up front, so lazy pages never trigger a mid-session reload.
 * Specs and `__tests__` helpers stay out; they import Node-only test
 * code (msw's server) that the browser build cannot resolve.
 */
export const DEP_SCAN_ENTRIES = ['index.html', 'src/pages/**/*.tsx', '!src/**/*.spec.tsx', '!src/**/__tests__/**']
