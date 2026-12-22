import { semanticTokens as forge } from '../forge/semantic-tokens'

/** Forge's tokens over Studio's palette. The primary action is ink in both modes: green stays for the brand and for
 *  what is live or passed. */
export const semanticTokens = {
  ...forge,
  colors: {
    ...forge.colors,
    action: { default: 'day.ink', _dark: 'night.ink' },
    'action.contrast': { default: 'day.canvas', _dark: 'day.ink' },
  },
}
