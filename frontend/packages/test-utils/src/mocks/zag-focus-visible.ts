// Stub for @zag-js/focus-visible in tests.
// Real module monkey-patches HTMLElement.prototype.focus, which jsdom locks down.
export const trackFocusVisible = () => () => {}
export const trackInteractionModality = () => () => {}
export const setupGlobalFocusEvents = () => {}
export const isFocusVisible = () => false
export const getInteractionModality = () => 'pointer'
