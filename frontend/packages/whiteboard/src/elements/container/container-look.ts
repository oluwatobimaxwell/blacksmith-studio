import type { WordsLook } from '../../registry/element-definition'
import { colourOf } from '../shared/board-colours'
import { pixelsOf } from '../shared/text-sizes'
import type { ContainerElement } from './container-element'

/** A group's colour, gray when it names none. */
export const containerColour = (group: ContainerElement) => colourOf(group.color ?? 'gray', group.tint)

/** A group's title: small and bold, in its colour's ink. */
export const containerLook = (group: ContainerElement): WordsLook => ({
  ink: containerColour(group).ink,
  bold: true,
  size: pixelsOf('small'),
})
