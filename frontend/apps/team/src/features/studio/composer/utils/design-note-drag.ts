import { noteDrag } from './note-drag'

/** A design note picked up to drop on the chat, which passes it on with the next message. */
const designNoteDrag = noteDrag('application/x-blacksmith-design-note')

export const { start: startDesignNoteDrag, carries: carriesDesignNote, read: readDesignNoteDrag } = designNoteDrag
