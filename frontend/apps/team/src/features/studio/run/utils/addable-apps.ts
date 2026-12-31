import type { ChatCodebase, SessionApp } from '@blacksmith/api'

/** The apps a chat could work on too, of the codebases the server lists for it. */
export function addableApps(codebases: readonly ChatCodebase[]): SessionApp[] {
  return codebases
    .filter((codebase) => codebase.kind === 'app' && !codebase.on_chat && codebase.id)
    .map((codebase) => ({ id: codebase.id!, name: codebase.name, logo_url: codebase.logo_url }))
}
