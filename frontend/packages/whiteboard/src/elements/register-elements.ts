import { registerElement } from '../registry/element-registry'
import { arrowDefinition } from './arrow/arrow-definition'
import { containerDefinition } from './container/container-definition'
import { imageDefinition } from './image/image-definition'
import { noteDefinition } from './note/note-definition'
import { shapeDefinition } from './shape/shape-definition'
import { strokeDefinition } from './stroke/stroke-definition'
import { tableDefinition } from './table/table-definition'
import { textDefinition } from './text/text-definition'

/** Every type of element the board draws. A new type is a folder beside these and one line here. */
export function registerElements() {
  registerElement(shapeDefinition)
  registerElement(textDefinition)
  registerElement(arrowDefinition)
  registerElement(noteDefinition)
  registerElement(containerDefinition)
  registerElement(strokeDefinition)
  registerElement(tableDefinition)
  registerElement(imageDefinition)
}
