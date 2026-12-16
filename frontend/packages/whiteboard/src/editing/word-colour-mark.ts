import { Mark } from '@tiptap/core'
import { wordInk } from '../elements/shared/board-colours'

/** Words in a colour of their own, by the board's name or a code, drawn in the ink the board draws them in. */
export const WordColourMark = Mark.create({
  name: 'colour',
  addAttributes() {
    return {
      value: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-colour'),
        renderHTML: (attributes) =>
          attributes.value ? { 'data-colour': attributes.value, style: `color: ${wordInk(attributes.value)}` } : {},
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-colour]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0]
  },
})
