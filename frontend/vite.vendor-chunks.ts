/**
 * Vendor libraries every page needs, each in a chunk of its own so a
 * deploy that only changes app code leaves them cached in the browser.
 *
 * Only always-loaded libraries belong here. A library that some lazy
 * page uses must stay out: a manual chunk is loaded whole as soon as
 * anything in it is needed, so grouping it here would pull it back
 * into the first load.
 */
const VENDOR_GROUPS: ReadonlyArray<readonly [string, RegExp]> = [
  ['vendor-react', /\/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run\/router)\//],
  [
    'vendor-chakra',
    /\/node_modules\/(@chakra-ui|@emotion|framer-motion|@popperjs|@zag-js|react-focus-lock|focus-lock|react-remove-scroll[^/]*|aria-hidden)\//,
  ],
  ['vendor-firebase', /\/node_modules\/(firebase|@firebase|idb)\//],
  ['vendor-sentry', /\/node_modules\/@sentry(-internal)?\//],
  ['vendor-query', /\/node_modules\/@tanstack\/(query-core|react-query)\//],
]

export function vendorChunk(id: string): string | undefined {
  return VENDOR_GROUPS.find(([, pattern]) => pattern.test(id))?.[0]
}
