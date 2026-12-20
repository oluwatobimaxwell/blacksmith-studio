import { jsonFile } from './json-file.js'

/** A new app's manifest: a tab in Studio, reading the project's tickets, and a backend with one tool for the agent. */
export function starterManifest(id: string, name: string, serverEntry: string): string {
  const manifest = {
    id,
    version: '0.1.0',
    studioApi: '2026-12',
    name,
    description: `${name} opens as a tab in Studio.`,
    group: { label: name, hint: 'Opens in its own tab', section: 'Work', icon: 'code' },
    shows: { in: ['chat', 'session', 'task'] },
    adds: { tab: { ui: 'ui/tab/index.html' }, tools: [{ name: 'greet', description: 'Greets someone by name.' }] },
    permissions: { required: [{ scope: 'tickets:read', reason: "To count the project's tickets." }] },
    server: { runtime: 'node22', entry: serverEntry },
  }
  return jsonFile(manifest)
}
