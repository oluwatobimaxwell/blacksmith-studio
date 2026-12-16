/** Where a page of the old org area now lives, from what followed `/org/` in its address: the overview is the
 *  workspace's root, its projects are the workspace's projects, and billing left settings. */
export function currentOrgPath(rest: string): string {
  if (rest.startsWith('team-projects')) return 'projects'
  if (rest.startsWith('settings/billing')) return rest.replace('settings/billing', 'billing')
  return rest
}
