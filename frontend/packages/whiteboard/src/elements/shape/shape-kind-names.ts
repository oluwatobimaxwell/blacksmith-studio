import type { ShapeKind } from './shape-outlines'

/** Each kind of shape as menus name it. */
export const SHAPE_KIND_NAMES: Record<ShapeKind, string> = {
  rect: 'Rectangle',
  rounded: 'Rounded',
  pill: 'Pill',
  ellipse: 'Ellipse',
  diamond: 'Diamond',
  hexagon: 'Hexagon',
  parallelogram: 'Parallelogram',
  database: 'Database',
  circle: 'Circle',
  document: 'Document',
  cloud: 'Cloud',
  person: 'Person',
}
