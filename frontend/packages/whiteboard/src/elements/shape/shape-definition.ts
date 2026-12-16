import type { ElementDefinition } from '../../registry/element-definition'
import { sizedBounds, sizedResize } from '../shared/sized-box'
import type { ShapeElement } from './shape-element'
import { ShapeKindControl } from './shape-kind-control'
import { ShapeKindIcon } from './shape-kind-icon'
import { shapeLook } from './shape-look'
import { SHAPE_KIND_NAMES } from './shape-kind-names'
import { kindSize, SHAPE_KINDS, shapeKindOf } from './shape-outlines'
import { ShapeView } from './shape-view'

/** Blocks: the kinds of shape, filled, with words; the shape tool makes the kind last chosen from its menu. */
export const shapeDefinition: ElementDefinition<ShapeElement> = {
  type: 'shape',
  label: 'Shape',
  create: (id, at, variant) => {
    const kind = shapeKindOf(variant)
    const { w, h } = kindSize(kind)
    return { id, type: 'shape', kind, x: at.x - w / 2, y: at.y - h / 2, w, h, color: 'gray' }
  },
  variants: {
    list: ['rounded' as const, ...SHAPE_KINDS.filter((kind) => kind !== 'rounded')].map((kind) => ({
      name: kind,
      label: SHAPE_KIND_NAMES[kind],
    })),
    Icon: ShapeKindIcon,
  },
  bounds: sizedBounds,
  connectable: true,
  resize: sizedResize,
  words: { get: (element) => element.text ?? '', set: (element, text) => ({ ...element, text }), look: shapeLook },
  View: ShapeView,
  controls: [ShapeKindControl, 'textSize', 'bold', 'italic', 'fill', 'align', 'lock', 'delete'],
}
