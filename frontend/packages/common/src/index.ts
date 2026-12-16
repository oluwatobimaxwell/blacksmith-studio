/**
 * `@blacksmith/common` — cross-app feature modules.
 *
 * Houses domain-aware components + hooks that are shared between
 * apps but aren't pure design-system atoms (those live in
 * `@blacksmith/ui-kit`). Each feature gets its own folder under
 * `src/` and is re-exported below. Adding a new feature is just
 * one more folder + one more re-export line.
 */

export * from './agents'
export * from './codebase'
export * from './comments'
export * from './consent'
export * from './github'
export * from './hooks'
export * from './media'
export * from './members'
export * from './mention-picker'
export * from './picker-menu'
export * from './notifications'
export * from './org'
export * from './panel-empty'
export * from './pr-diff'
export * from './review'
export * from './upload-picker'
export * from './utils'
export * from './workspace'
export * from './workstrip'
export * from './activity-log'
export * from './project-wizard'
export * from './stack-picker'
export * from './date-range-menu'
export * from './archetype-picker'
export * from './setup-flow'
export * from './canvas-viewer'
export * from './account-switcher'
