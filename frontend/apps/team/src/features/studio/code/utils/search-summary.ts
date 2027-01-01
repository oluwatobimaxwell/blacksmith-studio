import pluralize from 'pluralize'
import type { CodebaseSearch } from '@blacksmith/api'

/** What a search found, in a line: "12 results in 4 files", with a note when more matched than are listed. */
export function searchSummary(found: CodebaseSearch): string {
  if (found.total === 0) return 'No results'
  const results = `${found.truncated ? 'More than ' : ''}${pluralize('result', found.total, true)}`
  return `${results} in ${pluralize('file', found.files.length, true)}`
}

/** Where a search looked: the branch, named, with what the machine has not pushed while one is running; the default
 *  branch before the ticket has one. `branch` is empty when the branch is not named. */
export function searchPlace(scope: CodebaseSearch['scope'], branch: string): { branch: string; text: string } {
  if (scope === 'default_branch') return { branch: '', text: 'the default branch, until this ticket has one' }
  if (scope === 'machine')
    return branch
      ? { branch, text: ' on the agent computer, with what is not pushed' }
      : { branch: '', text: 'the agent computer, with what is not pushed' }
  return { branch, text: '' }
}
