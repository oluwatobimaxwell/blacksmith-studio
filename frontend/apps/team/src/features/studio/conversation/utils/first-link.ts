import { find } from 'linkifyjs'

/** The first https address in some words, the one a message's preview card is for; none without one. */
export function firstLinkOf(text: string): string | null {
  return find(text, 'url').find((link) => link.href.startsWith('https://'))?.href ?? null
}
