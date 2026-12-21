import type { ChatCodebase, SessionApp } from '@blacksmith/api'

/** A new chat's codebases, as the project's are listed, with the apps chosen for it on it. */
export function withDraftApps(codebases: readonly ChatCodebase[], apps: readonly SessionApp[]): ChatCodebase[] {
  const chosen = new Set(apps.map((app) => app.id))
  const [repository, ...others] = codebases
  const on = others.filter((codebase) => codebase.id && chosen.has(codebase.id))
  const off = others.filter((codebase) => !codebase.id || !chosen.has(codebase.id))
  return [
    ...(repository ? [repository] : []),
    ...on.map((codebase) => ({ ...codebase, on_chat: true })),
    ...off,
  ]
}
