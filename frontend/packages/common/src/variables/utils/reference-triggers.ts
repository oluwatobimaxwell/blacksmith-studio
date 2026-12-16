import type { MentionTrigger } from '@blacksmith/ui-kit'

/** What opens the reference picker in a value: `@` outside a word, so an email or `user:pass@host` never does; or
 *  `{env.` as a reference is written, not after another `{`, which makes `{{` a brace. */
export const REFERENCE_TRIGGERS: readonly MentionTrigger[] = [
  { text: '@', notAfter: /[A-Za-z0-9]/ },
  { text: '{env.', notAfter: /\{/, closesWith: '}' },
]

/** How to pick a reference, said where a value can hold one. */
export const REFERENCE_HINT = 'Type @ to refer to a service or another variable.'
