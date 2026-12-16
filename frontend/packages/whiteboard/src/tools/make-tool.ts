import { nextId } from '../model/next-id'
import { definitionOf } from '../registry/element-registry'
import type { Tool } from './tool'

/** Making one element of a type where the board is pressed, or dragged out for a type drawn that way: it is chosen,
 *  its words opened for typing when it has any, and the hand goes back to choosing; of one of the type's variants when
 *  one is named. */
export const makeTool = (type: string, variant?: string): Tool => ({
  start: (store, input) => {
    const { point } = input
    const definition = definitionOf(type)
    if (!definition) return null
    if (definition.draw) return definition.draw(store, input)
    const state = store.getState()
    const element = definition.create(nextId(Object.keys(state.board.elements)), point, variant)
    state.add(element)
    state.select([element.id])
    state.setTool('select')
    if (definition.words) state.startEditing(element.id)
    return null
  },
})
