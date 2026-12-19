import pluralize from 'pluralize'

/** How many apps the list shows, as a reader says it: all of them ("3 apps"), or the part a search finds ("1 of 3 apps"). */
export function appsCount(shown: number, total: number): string {
  return shown === total ? pluralize('app', total, true) : `${shown} of ${pluralize('app', total, true)}`
}
