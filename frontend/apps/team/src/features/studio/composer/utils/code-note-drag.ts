import { noteDrag } from './note-drag'

/** A review comment picked up to drop on the chat, which passes it on with the next message. */
const codeNoteDrag = noteDrag('application/x-blacksmith-code-note')

export const { start: startCodeNoteDrag, carries: carriesCodeNote, read: readCodeNoteDrag } = codeNoteDrag
