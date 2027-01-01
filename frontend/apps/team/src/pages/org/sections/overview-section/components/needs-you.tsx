import { FoldingGroup } from '@blacksmith/common/folding-group'
import { RecordList } from '@blacksmith/ui-kit'
import { AttentionRow, type AttentionItem } from '@blacksmith/common/org/overview'
import { CappedList } from '@/shared/components/dashboard-card'

/** The most the list shows before the rest open in a drawer. */
const SHOWN = 5

/** What waits on someone, worst first, each opening where to go about it. Shown only when something does. */
export function NeedsYou({ items }: { items: AttentionItem[] }) {
  return (
    <FoldingGroup label="Needs you" count={items.length} isOnPage>
      <CappedList
        items={items}
        shown={SHOWN}
        title="Needs you"
        subtitle="Everything that waits on someone, worst first."
        render={(shown) => (
          <RecordList
            items={shown}
            getItemKey={(item) => item.id}
            renderItem={(item) => <AttentionRow item={item} isOnPage />}
            isOnPage
          />
        )}
      />
    </FoldingGroup>
  )
}
