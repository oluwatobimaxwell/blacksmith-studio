import { useMemo } from 'react'
import type { CodebaseGraph } from '@/api/hooks/projects'

export interface TreeEntry {
  /** Full repository-relative path. A folder has no trailing slash. */
  path: string
  name: string
  kind: 'folder' | 'file'
  /** Files inside, counting every level down. Zero for a file. */
  fileCount: number
  /** For a file, how many files import it. For a folder, how many
   *  imports reach into it from outside itself. Both answer the same
   *  question at their own scale: how much depends on this. */
  importedBy: number
  imports: number
  language: string
}

export interface LevelLink {
  source: string
  target: string
  /** How many file-level imports this one arrow stands for. A folder
   *  arrow is never one import; saying how many is the difference
   *  between "these are related" and "this is the seam". */
  weight: number
}

export interface TreeLevel {
  /** The folder being looked at. Empty string is the repository root. */
  path: string
  entries: TreeEntry[]
  links: LevelLink[]
  /** Imports crossing this folder's boundary, in each direction. What
   *  it costs the rest of the project, and what it depends on. */
  incoming: number
  outgoing: number
  fileCount: number
}

/**
 * The repository as something you walk into, one folder at a time.
 *
 * A node-link diagram of every file at once answers "how tangled is
 * this" and almost nothing else — the honest reading of two hundred
 * marks and five hundred arcs is that it is complicated. A tree
 * answers the question somebody actually arrives with, which is "what
 * is in here", and it answers it again one level down, and again,
 * without ever putting more on screen than a person can hold.
 *
 * The imports are still the point. They are rolled up to whatever
 * level is on screen: at the root, `backend` imports `frontend` zero
 * times and that is worth knowing; inside an app, `views.py` imports
 * `models.py` eleven times and that is the shape of the app. Same
 * data, aggregated to the altitude you are flying at.
 */
export function useCodebaseTree(graph: CodebaseGraph | undefined, path: string): TreeLevel {
  const files = useMemo(() => graph?.nodes ?? [], [graph])
  const edges = useMemo(() => graph?.edges ?? [], [graph])

  return useMemo(() => {
    const prefix = path ? `${path}/` : ''
    const inside = files.filter((file) => file.path.startsWith(prefix))

    // Every file below here folded onto the one child of this folder
    // that contains it. That map is what turns file imports into the
    // arrows between the things actually on screen.
    const owner = new Map<string, string>()
    const entries = new Map<string, TreeEntry>()

    inside.forEach((file) => {
      const rest = file.path.slice(prefix.length)
      const slash = rest.indexOf('/')
      const isFolder = slash !== -1
      const name = isFolder ? rest.slice(0, slash) : rest
      const entryPath = `${prefix}${name}`

      owner.set(file.path, entryPath)

      const existing = entries.get(entryPath)
      if (existing) {
        entries.set(entryPath, {
          ...existing,
          fileCount: existing.fileCount + 1,
        })
        return
      }
      entries.set(entryPath, {
        path: entryPath,
        name,
        kind: isFolder ? 'folder' : 'file',
        fileCount: isFolder ? 1 : 0,
        importedBy: isFolder ? 0 : file.imported_by,
        imports: isFolder ? 0 : file.imports,
        language: isFolder ? '' : file.language,
      })
    })

    // Keyed on the pair itself rather than a joined string, so the
    // two halves come back out typed instead of being split apart
    // again and hoped over.
    const weights = new Map<string, { source: string; target: string; weight: number }>()
    let incoming = 0
    let outgoing = 0

    edges.forEach((edge) => {
      const from = owner.get(edge.source)
      const to = owner.get(edge.target)

      if (from && to) {
        // Both under this folder. An import between two files in the
        // same child is internal to that child and says nothing at
        // this altitude.
        if (from === to) return
        const key = `${from}→${to}`
        const seen = weights.get(key)
        weights.set(key, seen ? { ...seen, weight: seen.weight + 1 } : { source: from, target: to, weight: 1 })
        return
      }
      if (to && !from) incoming += 1
      if (from && !to) outgoing += 1
    })

    // A folder's weight is what reaches into it from its siblings,
    // which is the folder-scale version of "how many files import
    // this".
    const links: LevelLink[] = [...weights.values()]

    links.forEach((link) => {
      const target = entries.get(link.target)
      const source = entries.get(link.source)
      if (target?.kind === 'folder') {
        entries.set(link.target, {
          ...target,
          importedBy: target.importedBy + link.weight,
        })
      }
      if (source?.kind === 'folder') {
        entries.set(link.source, {
          ...source,
          imports: source.imports + link.weight,
        })
      }
    })

    return {
      path,
      entries: [...entries.values()].sort(order),
      links: links.sort((a, b) => b.weight - a.weight),
      incoming,
      outgoing,
      fileCount: inside.length,
    }
  }, [files, edges, path])
}

/** Folders before files, then whatever depends on most first, then by
 *  name. Stable, and it puts the thing worth opening at the top. */
function order(a: TreeEntry, b: TreeEntry): number {
  if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1
  return b.importedBy - a.importedBy || a.name.localeCompare(b.name)
}
