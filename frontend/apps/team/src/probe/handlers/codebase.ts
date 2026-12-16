import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { REPO_FILES, languageOf } from '../ledger/codebase/repo'
import { repoFile } from '../ledger/codebase/repo-file'
import { repoListing } from '../ledger/codebase/repo-listing'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** The folder a file is grouped under: the app it belongs to (`invoices`, `frontend/src/pages`), or the root. */
function groupOf(path: string) {
  const folders = path.split('/').slice(0, -1)
  const depth = folders[0] === 'frontend' ? 3 : 1
  return folders.slice(0, depth).join('/') || '.'
}

function graph() {
  const edges = REPO_FILES.flatMap((file) => (file.imports ?? []).map((target) => ({ source: file.path, target })))
  const nodes = REPO_FILES.map((file) => ({
    path: file.path,
    group: groupOf(file.path),
    language: languageOf(file.path),
    imported_by: edges.filter((edge) => edge.target === file.path).length,
    imports: file.imports?.length ?? 0,
  }))
  return {
    status: 'ready',
    nodes,
    edges,
    files_scanned: nodes.length,
    truncated: false,
    unresolved: 0,
    built_at: '2026-12-02T08:00:00Z',
    revision: 'b71d0e4',
  }
}

/** Ledger's repository: its folders, its files, and what imports what. */
export const ledgerCodebaseHandlers = [
  http.get(api('/api/projects/:id/codebase/entries/'), ({ request }) =>
    HttpResponse.json(repoListing(new URL(request.url).searchParams.get('path') ?? '')),
  ),
  http.get(api('/api/projects/:id/codebase/file/'), ({ request }) =>
    HttpResponse.json(repoFile(new URL(request.url).searchParams.get('path') ?? '')),
  ),
  http.get(api('/api/projects/:id/codebase/graph/'), () => HttpResponse.json(graph())),
]
