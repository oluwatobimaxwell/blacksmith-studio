import { RecordList, Text } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '@blacksmith/common/folding-group'
import { useTicketDrawer } from '@/shared/ticket-link'
import type { AttentionItem } from '@/shared/utils'
import { AttentionRow } from './attention-row'

const SHOWN = 6

/** The open tasks someone should look at today, the worst first, or, when there are none, that all is well. */
export function AttentionGroup({ items }: { items: AttentionItem[] }) {
  const { hrefOf } = useTicketDrawer()
  const hidden = items.length - SHOWN
  return (
    <FoldingGroup label="Needs attention" count={items.length || undefined} isOnPage>
      {items.length === 0 ? (
        <FoldingGroupEmpty>All clear. Nothing is blocked, overdue or sent back by review.</FoldingGroupEmpty>
      ) : (
        <>
          <RecordList
            items={items.slice(0, SHOWN)}
            getItemKey={(item) => item.task.id}
            renderItem={(item) => <AttentionRow item={item} hrefOf={hrefOf} />}
            isOnPage
          />
          {hidden > 0 && (
            <Text fontSize="13px" color="ink.faint" pt="sm">
              {hidden} more on the board
            </Text>
          )}
        </>
      )}
    </FoldingGroup>
  )
}
