import { RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup } from '../../folding-group'
import { MoveLineText } from '../../environments/tabs/server/components/move-line-text'
import type { EnvironmentServersModel } from '../hooks/use-environment-servers'
import { ServerRow } from './server-row'

/** The environment's servers under a folding heading, a row each that opens to what runs on it; under them how a
 *  move to another main stands. */
export function ServersList({ servers }: { servers: EnvironmentServersModel }) {
  return (
    <FoldingGroup label="Servers" count={servers.tiles.length} isOnPage>
      <RecordList
        items={servers.tiles}
        getItemKey={(tile) => tile.node.id}
        renderItem={(tile) => (
          <ServerRow
            tile={tile}
            mainId={servers.mainId}
            onOpen={tile.machine ? () => servers.open(tile.node) : undefined}
          />
        )}
        isOnPage
      />
      <MoveLineText line={servers.handoverLine} />
    </FoldingGroup>
  )
}
