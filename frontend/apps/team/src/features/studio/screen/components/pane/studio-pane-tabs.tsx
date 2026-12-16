import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { Flex } from '@blacksmith/ui-kit'
import type { StudioTabsState } from '../../hooks/use-studio-tabs'
import { useTabReorder } from '../../hooks/use-tab-reorder'
import { StudioPaneTab } from './studio-pane-tab'

/** The tabs open beside the chat, in the order they were put in, each dragged along the strip to a new place. */
export function StudioPaneTabs({ tabs }: { tabs: StudioTabsState }) {
  const reorder = useTabReorder(tabs.order.onMove)
  return (
    <DndContext sensors={reorder.sensors} collisionDetection={closestCenter} onDragEnd={reorder.onDragEnd}>
      <SortableContext items={tabs.order.keys} strategy={horizontalListSortingStrategy}>
        <Flex as="nav" aria-label="Open tabs" align="center" gap="2px">
          {tabs.open.map((tab) => (
            <StudioPaneTab key={tab.key} tab={tab} />
          ))}
        </Flex>
      </SortableContext>
    </DndContext>
  )
}
