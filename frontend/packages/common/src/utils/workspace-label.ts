/** The owning workspace's name when the viewer is in it too, else who looks after it. */
export function workspaceLabel(organizationId: string, workspaces: { id: string; name: string }[] | null): string {
  if (!organizationId) return 'Not linked to a workspace.'
  if (!workspaces) return 'Managed by the project owner.'
  return workspaces.find((w) => w.id === organizationId)?.name ?? 'A workspace managed by the project owner.'
}
