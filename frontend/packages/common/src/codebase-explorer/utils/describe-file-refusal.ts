export interface FileRefusal {
  /** Says what happened, in the file's own terms. */
  title: string
  /** Why, and what it means for the reader. */
  detail: string
  /** Whether GitHub is the answer. It is for a file that is really
   *  there and simply will not render here; it is no help at all for
   *  one that is missing or a repository that is still being fetched. */
  showGithub: boolean
}

/**
 * What to say when a file will not open.
 *
 * The server already sends a sentence, and for a while the page just
 * printed it under the words "Nothing to show". That was wrong twice.
 * "Nothing to show" is not what happened — the file exists, and in
 * most of these cases it is perfectly readable somewhere else — and
 * the one useful next step was buried in the middle of the sentence
 * as the words "open it on GitHub" rather than offered as something
 * to press.
 *
 * So each reason gets its own heading and its own next step. The
 * server's sentence stays as the fallback for anything not listed:
 * it is written by the code that actually refused, so it is never
 * wrong, only general.
 */
export function describeFileRefusal(
  code: string | null | undefined,
  serverMessage: string | null | undefined,
): FileRefusal {
  const fallback = serverMessage || 'That file could not be read.'

  switch (code) {
    case 'too_large':
    case 'too_long':
      return {
        title: 'Too big to open here',
        detail: 'This one is past what the viewer will lay out in a browser. ' + 'The whole file is on GitHub.',
        showGithub: true,
      }
    case 'binary':
      return {
        title: 'Not a text file',
        detail: 'Images, fonts and compiled output have no source to show. ' + 'GitHub will render it if anything can.',
        showGithub: true,
      }
    case 'not_found':
      return {
        title: 'Not in this copy of the repository',
        detail:
          'It may have been renamed or deleted since this checkout was ' +
          'taken. Refresh from the toolbar to pull the latest.',
        showGithub: false,
      }
    case 'not_a_file':
      return {
        title: 'A link, not a file',
        detail: 'This points to a file elsewhere or to another repository, so it has no source of its own to show.',
        showGithub: true,
      }
    case 'is_a_directory':
      return {
        title: 'That is a folder',
        detail: 'Open it in the tree to see what is inside.',
        showGithub: false,
      }
    case 'sandbox_not_built_yet':
      return {
        title: 'Still fetching the code',
        detail: 'We are pulling a fresh copy of the repository. This takes a ' + 'moment; try again shortly.',
        showGithub: false,
      }
    case 'no_repo_connected':
    case 'github_app_not_installed':
      // The server's sentence names the exact gate and what unblocks
      // it, which is more use than a paraphrase.
      return { title: 'No code to read yet', detail: fallback, showGithub: false }
    default:
      return { title: 'That file could not be read', detail: fallback, showGithub: false }
  }
}
