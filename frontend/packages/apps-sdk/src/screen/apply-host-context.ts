import type { HostContext } from '../protocol/host-context.js'

/** Puts Studio's colours and theme on an element, the page by default, so a screen looks like the page around it:
 *  each style variable as a CSS variable, and the theme as `data-theme`. */
export function applyHostContext(context: HostContext, element: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(context.styles.variables)) element.style.setProperty(name, value)
  element.dataset.theme = context.theme
}
