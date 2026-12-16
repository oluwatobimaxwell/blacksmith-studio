export type ThemeName = 'forge' | 'classic' | 'sage'

const NAMED: ThemeName[] = ['classic', 'sage']

/** Forge unless the flag names another theme, so a typo or an unset
 *  variable lands on the current design. */
export function resolveThemeName(flag: string | undefined): ThemeName {
  const name = flag?.trim().toLowerCase()
  return NAMED.find((n) => n === name) ?? 'forge'
}

/** `VITE_THEME=classic` falls back to the pre-forge theme; `sage` picks
 *  the green-tinted one. Optional chaining because the website builds with
 *  Next, where `import.meta.env` does not exist. */
export const themeName: ThemeName = resolveThemeName(import.meta.env?.VITE_THEME)

/** Sage is forge repainted, so forge-shaped components treat it as forge. */
export const isForgeBased = themeName !== 'classic'
