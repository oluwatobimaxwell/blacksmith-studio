import { Badge } from '@blacksmith/ui-kit'

/** A connector switched off for the whole workspace: nothing can call it, whatever a project says. */
export function ConnectorOffBadge() {
  return <Badge intent="warning">Off for the workspace</Badge>
}
