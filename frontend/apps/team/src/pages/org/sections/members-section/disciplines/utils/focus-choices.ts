import { FOCUS_LABEL, PROJECT_FOCUSES } from '@blacksmith/common'

/** The value for a discipline whose work is not the code. */
export const NO_FOCUS = ''

/** What a discipline's people do on the code, as the discipline form offers it: nothing, or one of the engineering focuses. */
export const FOCUS_CHOICES = [
  { value: NO_FOCUS, label: 'Not on the code' },
  ...PROJECT_FOCUSES.map((focus) => ({ value: focus, label: FOCUS_LABEL[focus] })),
]
