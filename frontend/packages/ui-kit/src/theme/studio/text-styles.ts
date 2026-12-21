import { textStyles as forge } from '../forge'

/** Forge's type, with a task's code in the body's face in Studio: one font, its grey saying it is a code. */
export const textStyles = {
  ...forge,
  taskCode: {
    fontFamily: 'body',
    fontSize: '13px',
    color: 'ink.muted',
    fontWeight: 400,
    letterSpacing: 'normal',
    '&[data-yours]': { color: 'ink', fontWeight: 500 },
  },
  boardLaneLabel: { fontWeight: 500, fontSize: '13px', borderBottomColor: 'transparent' },
}
