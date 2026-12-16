import type { ElementDefinition } from '../../registry/element-definition'
import { sizedBounds, sizedResize } from '../shared/sized-box'
import type { ImageElement } from './image-element'
import { ImageView } from './image-view'

/** Pictures: added by pasting, dropping or picking a file, never made with a click. Resizing keeps their shape. */
export const imageDefinition: ElementDefinition<ImageElement> = {
  type: 'image',
  label: 'Picture',
  create: (id, at) => ({ id, type: 'image', x: at.x, y: at.y, w: 1, h: 1, upload: '' }),
  bounds: sizedBounds,
  connectable: true,
  resize: (image, box) => sizedResize(image, { ...box, h: box.w * (image.h / Math.max(1, image.w)) }),
  View: ImageView,
  controls: ['lock', 'delete'],
}
