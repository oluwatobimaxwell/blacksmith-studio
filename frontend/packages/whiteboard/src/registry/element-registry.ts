import type { ElementBase } from '../model/board-element'
import type { ElementDefinition } from './element-definition'

const definitions = new Map<string, ElementDefinition>()

/** Make a type of element known to every board. */
export function registerElement<E extends ElementBase>(definition: ElementDefinition<E>) {
  definitions.set(definition.type, definition as unknown as ElementDefinition)
}

/** The definition of an element's type, or undefined for a type no board knows: such an element is kept, not drawn. */
export const definitionOf = (type: string) => definitions.get(type)

/** Every type registered. */
export const registeredDefinitions = () => [...definitions.values()]
