import { GUTTER_PLUS_ROOM_PX } from '../gutter-plus/gutter-plus'

/** Code's line height, in whole pixels, shared by the viewer and the editors (`SourceEditor`, `CodeEditor`) so a file
 *  switching between them keeps every line where it was. Monaco draws only whole-pixel lines. */
export const CODE_LINE_HEIGHT_PX = 20

/** Space around the code in the viewer, and above it in the editor. */
export const CODE_INSET_PX = 16

/**
 * The viewer's line-number column, in pixels: room for the pick plus where lines can be picked, the numbers, and the
 * gap before the code. Fixed rather than grown by the widest number, so line 100 is not pushed right of line 99; a
 * longer number reaches left, into the room the plus uses. The editor's gutter is set to land on the same edges.
 */
export const CODE_GUTTER_PX = { pickRoom: GUTTER_PLUS_ROOM_PX, numbers: 14, gap: 16 } as const

/** The gutter's width, with or without room for the pick plus. */
export function codeGutterWidth(pickable: boolean): number {
  return (pickable ? CODE_GUTTER_PX.pickRoom : 0) + CODE_GUTTER_PX.numbers + CODE_GUTTER_PX.gap
}
