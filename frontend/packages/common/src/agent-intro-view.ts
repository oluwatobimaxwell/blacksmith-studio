/**
 * Narrow entry point for the agent introduction panel — safe for hosts
 * that don't have the SPA API client wired up (the marketing site's
 * Next.js build). `AgentIntro` takes only primitives and pulls nothing
 * from `@blacksmith/api`, so importing it through this file never drags
 * the top-level barrel's Vite-only `import.meta.env` side effects into
 * the module graph.
 *
 * SPA hosts (user, org apps) import it from the main
 * `@blacksmith/common` barrel instead.
 */

export { AgentIntro, type AgentIntroProps } from './agents/agent-intro'
