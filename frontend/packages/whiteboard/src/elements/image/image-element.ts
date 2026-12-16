import type { SizedElement } from '../../model/board-element'

/** A picture on the board: its file is in the bucket, named by its upload. */
export interface ImageElement extends SizedElement {
  type: 'image'
  upload: string
}
