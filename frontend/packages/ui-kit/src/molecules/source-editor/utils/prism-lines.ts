import { normalizeTokens, Prism } from 'prism-react-renderer'
import '../../code-viewer/register-languages'

/** `code` as `CodeViewer` tokenizes it: Prism, its hooks, then the same per-line tokens with their types. */
export function prismLines(code: string, language: string) {
  const grammar = Prism.languages[language.toLowerCase()]
  if (!grammar) return normalizeTokens([code])
  const env = { code, grammar, language, tokens: [] as ReturnType<typeof Prism.tokenize> }
  Prism.hooks.run('before-tokenize', env)
  env.tokens = Prism.tokenize(code, grammar)
  Prism.hooks.run('after-tokenize', env)
  return normalizeTokens(env.tokens)
}
