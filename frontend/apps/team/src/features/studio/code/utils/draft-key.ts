/** What a file's draft is kept under: its path, after the id of the Studio app it is a file of, so an app's file and
 *  the repository's at the same path keep drafts of their own. */
export function draftKey(path: string, app: string): string {
  return app ? `${app}:${path}` : path
}
