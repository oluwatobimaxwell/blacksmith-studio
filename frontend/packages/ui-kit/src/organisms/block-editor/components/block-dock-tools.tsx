import { Ellipsis, Image, List, Plus, Table } from 'lucide-react'
import { ActionMenu } from '../../../atoms/menu'
import { IconButton } from '../../../atoms/icon-button'
import { Tooltip } from '../../../atoms/tooltip'
import { ActionDockTrigger, dockIcon } from '../../../molecules/action-dock'
import type { BlockDockState } from '../use-block-dock'
import { BlockDockCounts } from './block-dock-counts'

/** The block tools of a doc's floating bar: a table, media, lists, any other block, and more (counts, font, undo, redo, copy). */
export function BlockDockTools({ dock }: { dock: BlockDockState }) {
  return (
    <>
      <Tooltip label="Table" openDelay={300}>
        <IconButton
          aria-label="Insert a table"
          icon={dockIcon(Table)}
          size="sm"
          variant="ghost"
          color="ink.muted"
          onClick={dock.table.onClick}
        />
      </Tooltip>
      <ActionMenu
        placement="top"
        trigger={<ActionDockTrigger aria-label="Insert media" icon={dockIcon(Image)} />}
        items={dock.media}
      />
      <ActionMenu
        placement="top"
        trigger={<ActionDockTrigger aria-label="Insert a list" icon={dockIcon(List)} />}
        items={dock.lists}
      />
      <ActionMenu
        placement="top"
        trigger={<ActionDockTrigger aria-label="Insert a block" icon={dockIcon(Plus)} />}
        items={dock.blocks}
      />
      <ActionMenu
        placement="top"
        trigger={<IconButton aria-label="More" icon={dockIcon(Ellipsis)} size="sm" variant="ghost" color="ink.muted" />}
        items={dock.more}
        onOpen={dock.readCounts}
        listHeader={<BlockDockCounts counts={dock.counts} />}
        listProps={{ minW: '240px' }}
      />
    </>
  )
}
