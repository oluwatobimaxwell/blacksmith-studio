import type { UseQueryResult } from '@tanstack/react-query'
import type { ProjectDocument } from '@blacksmith/api'

/** The type of each doc read so far, as one line of `id:format` pairs. A line, so a query reading several keeps the
 *  same answer while a doc's other fields change. */
export const docFormatsLine = (results: UseQueryResult<ProjectDocument>[]) =>
  results.flatMap((result) => (result.data ? [`${result.data.id}:${result.data.format}`] : [])).join('|')

/** The doc types a line of `id:format` pairs names, by id. */
export const docFormatsOf = (line: string): ReadonlyMap<string, string> =>
  new Map(line ? line.split('|').map((pair) => pair.split(':') as [string, string]) : [])
