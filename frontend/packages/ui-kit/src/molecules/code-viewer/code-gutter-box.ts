import { CODE_GUTTER_PX, codeGutterWidth } from './code-metrics'

/** The line-number column's shape: a fixed width, the number at its right, a longer one reaching left. */
export function codeGutterBox(pickable: boolean) {
  return {
    as: 'span' as const,
    display: 'flex',
    justifyContent: 'flex-end',
    userSelect: 'none' as const,
    color: 'ink.faint',
    flexShrink: 0,
    w: `${codeGutterWidth(pickable)}px`,
    pr: `${CODE_GUTTER_PX.gap}px`,
  }
}
