/**
 * How far the window behind a scene's card is faded back, per colour
 * mode, and the mask that dissolves it downwards: enough to read as the
 * app, never enough to be read.
 */
export const WINDOW_GHOST = {
  light: 0.45,
  dark: 0.4,
  mask: 'linear-gradient(to bottom, #000 0%, rgba(0, 0, 0, 0.6) 35%, transparent 80%)',
}
