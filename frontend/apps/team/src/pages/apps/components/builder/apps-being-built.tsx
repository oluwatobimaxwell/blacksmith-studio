import type { AppsBeingBuilt as Builds } from '../../hooks'
import { AppGroup } from '../list/app-group'
import { AppBuildRow } from './app-build-row'

/** The workspace's apps being built in Studio and not yet published, each opened in a new code chat. */
export function AppsBeingBuilt({ workspaceId, beingBuilt }: { workspaceId: string; beingBuilt: Builds }) {
  if (beingBuilt.builds.length === 0) return null
  return (
    <AppGroup title="Being built" columns={1}>
      {beingBuilt.builds.map((build) => (
        <AppBuildRow
          key={build.id}
          workspaceId={workspaceId}
          build={build}
          onOpen={() => beingBuilt.open(build)}
          isOpening={beingBuilt.isOpening}
        />
      ))}
    </AppGroup>
  )
}
