/** The pull request table's columns, one grid for its head and every row: the pull request, its author, its preview,
 *  how long it has waited, and its actions. On a phone each row stacks. */
export const PULL_REQUEST_COLUMNS = { base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 140px 150px 96px 140px' }

/** What each of the table's columns is called, in its head; the actions column has none. */
export const PULL_REQUEST_HEADS = ['Pull request', 'Author', 'Preview', 'Last moved', ''] as const
