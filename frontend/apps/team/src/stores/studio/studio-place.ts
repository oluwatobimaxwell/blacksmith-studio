import { PLACE_FIELDS, type StudioView } from './studio-view'

export type StudioPlace = Pick<StudioView, (typeof PLACE_FIELDS)[number]>

/** Where a chat's view is, as text, the same for the same place. */
export function placeKeyOf(view: StudioView): string {
  return JSON.stringify(Object.fromEntries(PLACE_FIELDS.map((field) => [field, view[field]])))
}

/** The place a key gives, to be put back into the view. */
export const placeOfKey = (key: string): StudioPlace => JSON.parse(key) as StudioPlace
