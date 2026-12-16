import type { ElementDefinition } from '../../registry/element-definition'
import { sizedBounds, sizedResize } from '../shared/sized-box'
import type { ContainerElement } from './container-element'
import { heldBy, hitsContainer, titleBox } from './container-parts'
import { containerLook } from './container-look'
import { CONTAINER_SIZE, CONTAINER_TITLE_INSET } from './container-sizes'
import { ContainerView } from './container-view'

/** Groups: a titled area made behind everything, that carries what lies inside it when it moves. */
export const containerDefinition: ElementDefinition<ContainerElement> = {
  type: 'container',
  label: 'Group',
  create: (id, at) => ({
    id,
    type: 'container',
    x: at.x - CONTAINER_SIZE.w / 2,
    y: at.y - CONTAINER_SIZE.h / 2,
    ...CONTAINER_SIZE,
    color: 'gray',
  }),
  behind: true,
  map: 'outline',
  bounds: sizedBounds,
  hit: hitsContainer,
  carries: heldBy,
  connectable: true,
  resize: sizedResize,
  words: {
    get: (group) => group.title ?? '',
    set: (group, title) => ({ ...group, title }),
    box: titleBox,
    layout: { align: 'left', inset: CONTAINER_TITLE_INSET },
    look: containerLook,
  },
  View: ContainerView,
  controls: ['fill', 'lock', 'delete'],
}
