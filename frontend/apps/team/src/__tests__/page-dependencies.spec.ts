/**
 * Pages may lean on each other, but never in a ring.
 *
 * A page importing another page is normal here — the task studio
 * reaches into `task` for helpers it shares. What is not fine
 * is two pages reaching *both* ways: the bundler then has to pick which
 * module initialises first, and the loser sees the other's exports as
 * `undefined` at module scope. It fails as a blank screen or an
 * unreadable "cannot access before initialization", far from the import
 * that caused it, and usually only in the build rather than in dev.
 *
 * The fix is always the same, so this test says it rather than leaving
 * it to be rediscovered: whatever both pages need belongs in
 * `shared/`, which neither of them owns. `moduleCoverage` and
 * `coverageSentence` moved there when the project home's curriculum
 * panel started counting what the learning page counts.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const PAGES = resolve(__dirname, '../pages')
// `from '…'`, a bare side-effect `import '…'`, and a dynamic
// `import('…')`. A ring built out of any of them is still a ring, and
// the first version of this test only saw the first kind.
const IMPORT = /(?:from|import)\s*\(?\s*'@\/pages\/([a-z0-9-]+)/g

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      return entry.name === '__tests__' ? [] : sourceFiles(full)
    }
    return /\.tsx?$/.test(entry.name) ? [full] : []
  })
}

/** `{ page: pages it imports }`, ignoring a page's own internals. */
function buildGraph(): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>()

  for (const file of sourceFiles(PAGES)) {
    const [page] = relative(PAGES, file).split('/')
    if (!page) continue
    const targets = graph.get(page) ?? new Set<string>()

    for (const [, imported] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      if (imported && imported !== page) targets.add(imported)
    }
    graph.set(page, targets)
  }
  return graph
}

/** Every import ring in the graph, each reported as the path round it. */
function findCycles(graph: Map<string, Set<string>>): string[] {
  const cycles: string[] = []
  const onPath: string[] = []
  const settled = new Set<string>()

  function walk(page: string) {
    const seen = onPath.indexOf(page)
    if (seen !== -1) {
      cycles.push([...onPath.slice(seen), page].join(' -> '))
      return
    }
    if (settled.has(page)) return

    onPath.push(page)
    for (const next of graph.get(page) ?? []) walk(next)
    onPath.pop()
    settled.add(page)
  }

  for (const page of graph.keys()) walk(page)
  return cycles
}

describe('page dependencies', () => {
  it('should not let two pages import each other', () => {
    expect(findCycles(buildGraph())).toEqual([])
  })

  it('should keep the learning and project pages independent', () => {
    // The pair that shares the most: both render a curriculum, its
    // coverage and its topics. Everything they share lives in
    // `shared/`, so neither has to reach for the other.
    const graph = buildGraph()

    expect([...(graph.get('project') ?? [])]).not.toContain('learning')
    expect([...(graph.get('learning') ?? [])]).not.toContain('project')
  })
})
