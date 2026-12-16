import type { ElementDefinition } from '../../registry/element-definition'
import { sizedBounds, sizedResize } from '../shared/sized-box'
import type { NoteElement } from './note-element'
import { NOTE_INSET, NOTE_SIDE } from './note-sizes'
import { noteLook } from './note-look'
import { NoteView } from './note-view'

/** Sticky notes: a square card centred where it is made, yellow, its words typed straight away. */
export const noteDefinition: ElementDefinition<NoteElement> = {
  type: 'note',
  label: 'Note',
  create: (id, at) => ({
    id,
    type: 'note',
    x: at.x - NOTE_SIDE / 2,
    y: at.y - NOTE_SIDE / 2,
    w: NOTE_SIDE,
    h: NOTE_SIDE,
    color: 'yellow',
  }),
  bounds: sizedBounds,
  connectable: true,
  resize: sizedResize,
  words: {
    get: (note) => note.text ?? '',
    set: (note, text) => ({ ...note, text }),
    layout: { align: 'left', inset: NOTE_INSET, top: true },
    look: noteLook,
  },
  View: NoteView,
  controls: ['textSize', 'bold', 'italic', 'fill', 'align', 'lock', 'delete'],
}
