import type { StudioView } from './studio-view'

/** The query keys the studio once kept its view in as text, each its field's own name but `q`. `case` was both the code
 *  search's "match case" (`1`) and the open test case. */
const TEXT_FIELDS = [
  'side',
  'step',
  'file',
  'diff',
  'turn',
  'reviews',
  'at',
  'width',
  'ticket',
] as const satisfies readonly (keyof StudioView)[]
export const VIEW_PARAMS = [...TEXT_FIELDS, 'q', 'tabs', 'line', 'case', 're', 'find', 'results'] as const

/** A chat's view as an address from before the studio kept it gave it: the tab in its path, the rest in its query
 *  (as the router reads it). Null when the address says nothing of it. */
export function viewFromAddress(view: string | undefined, params: URLSearchParams): Partial<StudioView> | null {
  const patch: Partial<StudioView> = {}
  TEXT_FIELDS.forEach((field) => {
    const value = params.get(field)
    if (value) patch[field] = value
  })
  if (view) patch.page = view
  const query = params.get('q')
  if (query) patch.query = query
  const tabs = params.get('tabs')
  if (tabs) patch.tabs = tabs.split(',').filter(Boolean)
  const line = Number(params.get('line'))
  if (line) patch.line = line
  const marked = params.get('case')
  if (marked === '1') patch.matchCase = true
  else if (marked) patch.testCase = marked
  if (params.get('re') === '1') patch.regex = true
  if (params.get('find') === '1') patch.focusSearch = true
  if (params.get('results') === 'hidden') patch.resultsHidden = true
  return Object.keys(patch).length ? patch : null
}
