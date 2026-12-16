import { memo } from 'react'
import { definitionOf } from '../registry/element-registry'
import { useBoard } from '../store/board-store-context'

/** One element drawn by its type's view, re-rendering only when it, its selection or its editing changes. */
export const ElementItem = memo(function ElementItem({ id }: { id: string }) {
  const element = useBoard((state) => state.board.elements[id])
  const isSelected = useBoard((state) => state.selection.includes(id))
  const isEditing = useBoard((state) => state.editing === id)
  const editingPart = useBoard((state) => (state.editing === id ? state.editingPart : null))
  const isAppearing = useBoard((state) => state.marks[id]?.kind === 'added')
  const definition = element && definitionOf(element.type)
  if (!definition) return null
  const { View } = definition
  return (
    <g className={isAppearing ? 'agent-appear' : undefined}>
      <View element={element} isSelected={isSelected} isEditing={isEditing} editingPart={editingPart} />
    </g>
  )
})
