const AND = new Intl.ListFormat('en', { type: 'conjunction' })

/** Names as a sentence lists them: "DeepWiki", "DeepWiki and Linear", "DeepWiki, Linear, and Sentry". */
export function formatList(items: readonly string[]): string {
  return AND.format(items)
}
