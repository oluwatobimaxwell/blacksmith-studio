import { isCustomColour } from '../../elements/shared/board-colours'

/** A colour's name as menus show it: a board colour by name, a custom one by its code. */
export const colourName = (colour: string) =>
  isCustomColour(colour) ? colour.toUpperCase() : colour.charAt(0).toUpperCase() + colour.slice(1)
