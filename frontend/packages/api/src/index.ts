// Side-effect: configure the generated SDK's client (baseUrl + interceptors).
import './client-setup'

export * from './token-provider'
export * from './token-store'
export * from './query-client'
export { shouldRetryUntilReached, untilReachedDelay } from './retry-policy'
export * from './api-error'
export * from './use-api-query'
export * from './use-api-mutation'
export * from './use-delivered-mutation'
export * from './ws'
export * from './api-url'

// Re-export the generated SDK + types + react-query options so callers
// can `import { aiAgentsListOptions } from '@blacksmith/api'` instead of
// reaching into the generated subpaths.
export * from './generated'
export * from './generated/@tanstack/react-query.gen'
