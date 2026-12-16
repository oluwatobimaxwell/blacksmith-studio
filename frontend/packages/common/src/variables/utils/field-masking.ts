/** Not a login form: keep password managers from filling or saving it. */
export const NO_AUTOFILL = {
  autoComplete: 'off',
  'data-1p-ignore': true,
  'data-lpignore': 'true',
  'data-form-type': 'other',
} as const

/** Hides what is typed without a password field, which browsers treat as a login. */
export const MASKED = { WebkitTextSecurity: 'disc' } as const

/** Every variable can be sensitive but a frontend one, which ends up in the browser. */
export function canBeSecret(target: string): boolean {
  return target !== 'frontend'
}
