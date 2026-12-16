/** One half of the row's pass or fail control: quiet until it is the result, then filled in its colour. */
export function markButtonTone(tone: 'success' | 'danger', isSet: boolean) {
  return {
    borderRadius: 'full',
    color: isSet ? 'surface.canvas' : 'ink.faint',
    bg: isSet ? tone : 'transparent',
    _hover: isSet ? { bg: tone } : { bg: `${tone}.soft`, color: tone },
  }
}
