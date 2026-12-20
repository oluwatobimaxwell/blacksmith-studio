import type { AppsBeingBuilt as Builds } from '../../hooks'
import { AppGroup } from '../list/app-group'
import { AppBuildRow } from './app-build-row'

/** The workspace's apps being built in Studio and not yet published, each opened in a new code chat. */
export function AppsBeingBuilt({ beingBuilt }: { beingBuilt: Builds }) {
  if (beingBuilt.builds.length === 0) return null
  return (
    <AppGroup title="Being built">
      {beingBuilt.builds.map((build) => (
        <AppBuildRow
          key={build.id}
          build={build}
          onOpen={() => beingBuilt.open(build)}
          isOpening={beingBuilt.isOpening}
        />
      ))}
    </AppGroup>
  )
}
