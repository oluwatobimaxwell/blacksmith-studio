/** The terminal socket's path for one container of a deploy, with the size it opens at. */
export function terminalPath(
  projectId: string,
  deploymentId: string,
  container: string,
  cols: number,
  rows: number,
): string {
  const query = new URLSearchParams({ container, cols: String(cols), rows: String(rows) })
  return `/ws/deployments/${projectId}/deployments/${deploymentId}/terminal/?${query.toString()}`
}
