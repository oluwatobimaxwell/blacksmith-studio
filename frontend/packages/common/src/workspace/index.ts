/**
 * `@blacksmith/common/workspace` — reusable pieces for a project
 * workspace layout (WorkspaceShell + NavRail sidebar).
 *
 * The layout wrapper handles collapse-state persistence; sidebar
 * primitives (SidebarSection, WorkspacePrimaryNav, rail items) are
 * config-driven so each app supplies its own paths + data hooks.
 */

export * from './brand'
export * from './layout'
export * from './sidebar-section'
export * from './sidebar-nav'
export * from './sidebar-list'
