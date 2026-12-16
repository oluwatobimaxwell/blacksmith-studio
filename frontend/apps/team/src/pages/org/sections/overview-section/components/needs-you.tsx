import { CircleCheck, Inbox } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Badge, Flex, RecordFrame, RecordRow } from '@blacksmith/ui-kit'
import { AttentionRow, type AttentionItem } from '@blacksmith/common/org/overview'
import { CappedList, DashboardCardHead } from '@/shared/components/dashboard-card'

/** The most the list shows before the rest open in a drawer. */
const SHOWN = 5

/** What waits on someone, worst first, each with where to go about it; one calm line when nothing does. */
export function NeedsYou({ items }: { items: AttentionItem[] }) {
  return (
    <Flex as="section" aria-label="Needs you" direction="column" gap="sm">
      <DashboardCardHead
        title="Needs you"
        icon={<Inbox size={13} strokeWidth={1.75} />}
        action={items.length > 0 ? <Badge intent="neutral">{items.length}</Badge> : undefined}
      />
      {items.length === 0 ? (
        <RecordFrame>
          <RecordRow
            title="Nothing needs you right now"
            start={
              <Box color="success" display="flex">
                <CircleCheck size={16} aria-hidden />
              </Box>
            }
          />
        </RecordFrame>
      ) : (
        <CappedList
          items={items}
          shown={SHOWN}
          title="Needs you"
          subtitle="Everything that waits on someone, worst first."
          render={(shown) => (
            <RecordFrame>
              {shown.map((item) => (
                <AttentionRow key={item.id} item={item} />
              ))}
            </RecordFrame>
          )}
        />
      )}
    </Flex>
  )
}
