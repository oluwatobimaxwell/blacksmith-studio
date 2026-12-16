import type { ElementDefinition } from '../../registry/element-definition'
import type { TextElement } from './text-element'
import { textBox } from './text-box'
import { TextView } from './text-view'

/** Words with no box. Resizing one sets the width it wraps at. */
export const textDefinition: ElementDefinition<TextElement> = {
  type: 'text',
  label: 'Text',
  create: (id, at) => ({ id, type: 'text', x: at.x, y: at.y, text: '' }),
  bounds: textBox,
  connectable: true,
  resize: (element, box) => ({ ...element, x: box.x, y: box.y, wrap: Math.max(40, Math.round(box.w)) }),
  words: {
    get: (element) => element.text,
    set: (element, text) => ({ ...element, text }),
    layout: { align: 'left', inset: 0, top: true },
    onlyWords: true,
  },
  View: TextView,
  controls: ['textSize', 'bold', 'italic', 'align', 'lock', 'delete'],
}
