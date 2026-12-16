/** A semantic colour with its light and dark values. */
export function modeToken(light: string, dark: string) {
  return { default: light, _dark: dark }
}
