import { REPO_FILES } from './repo'

/** The entries directly inside `dir` ('' for the root): folders first, each once. */
export function repoListing(dir: string) {
  const prefix = dir ? `${dir.replace(/\/$/, '')}/` : ''
  const seen = new Map<string, 'file' | 'dir'>()
  for (const { path } of REPO_FILES) {
    if (!path.startsWith(prefix)) continue
    const [name, ...rest] = path.slice(prefix.length).split('/')
    if (name) seen.set(name, rest.length ? 'dir' : (seen.get(name) ?? 'file'))
  }
  const entries = [...seen].map(([name, type]) => ({
    name,
    type,
    size_bytes: type === 'file' ? 1_800 + name.length * 97 : 0,
  }))
  entries.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1))
  return { path: dir, entries, truncated: false }
}
