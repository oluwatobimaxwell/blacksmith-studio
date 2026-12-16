/**
 * Where Prism's grammars stop short of what VS Code colours, filled in, for the viewer and the editor alike (both read
 * code through this copy of Prism).
 *
 * TypeScript: Prism builds its grammar by copying JavaScript's before the extra JavaScript rules (property reads, type
 * references, method calls, imports) are added, so a `.ts` file came out plainer than the same code in a `.tsx`. They
 * are copied across, each where JavaScript has it.
 *
 * JavaScript and TypeScript: a method call is a `property-access` as well as a `function`, and the last of a token's
 * types decides its colour, so its types are put in the order that keeps calls coloured as calls while a plain
 * property read (`item.size`) takes the property colour.
 *
 * Control flow: VS Code colours `if`, `return`, `await`, `import` and the like apart from the keywords that declare
 * (`const`, `function`, `def`, `class`), and Prism has one `keyword` for both, so the control words are matched first
 * as `control`.
 *
 * Python: Prism knows `def` names, classes being declared, keywords and builtins, and nothing else, so calls,
 * attributes, class names, constants and `self` all read as plain text. Added here, after the keywords, builtins and
 * booleans so those keep their colours (`None` stays a boolean), and decorators coloured as the functions they are
 * rather than as punctuation. Its builtins (`len`, `print`) are coloured as the functions they are called as, and `self`
 * as `this` is.
 */
import { Prism } from 'prism-react-renderer'

type Rules = Record<string, unknown>

const javascript = Prism.languages.javascript as Rules
const typescriptGains: Array<[before: string, keys: string[]]> = [
  ['constant', ['known-class-name']],
  ['keyword', ['imports', 'exports']],
  ['function', ['method']],
  ['operator', ['spread', 'arrow']],
  ['punctuation', ['property-access', 'maybe-class-name', 'dom', 'console']],
]
for (const [before, keys] of typescriptGains) {
  const missing = keys.filter((key) => javascript[key] && !(key in (Prism.languages.typescript as Rules)))
  if (missing.length)
    Prism.languages.insertBefore('typescript', before, Object.fromEntries(missing.map((key) => [key, javascript[key]])))
}

for (const id of ['javascript', 'typescript', 'jsx', 'tsx']) {
  const method = (Prism.languages[id] as Rules | undefined)?.method as { alias?: string | string[] } | undefined
  if (method) method.alias = ['property-access', 'function']
}

const JS_CONTROL =
  /(^|[^.$\w])(?:if|else|for|while|do|switch|case|default|break|continue|return|throw|try|catch|finally|import|export|as|await|yield|from(?=\s*(?:['"]|$)))(?![$\w])/
for (const id of ['javascript', 'jsx', 'typescript', 'tsx']) {
  if (Prism.languages[id])
    Prism.languages.insertBefore(id, 'keyword', {
      'control-flow': { pattern: JS_CONTROL, lookbehind: true, alias: 'control' },
    })
}

const python = Prism.languages.python
if (python) {
  const rules = python as Rules
  ;(rules.decorator as { alias?: string | string[] }).alias = 'function'
  rules.builtin = { pattern: rules.builtin, alias: 'function' }
  Prism.languages.insertBefore('python', 'keyword', {
    'control-flow': {
      pattern:
        /\b(?:if|elif|else|for|while|break|continue|return|try|except|finally|raise|with|import|from|as|yield|await|pass|assert|del)\b/,
      alias: 'control',
    },
  })
  Prism.languages.insertBefore('python', 'number', {
    self: { pattern: /\b(?:self|cls)\b/, alias: 'keyword' },
    call: { pattern: /\b[A-Za-z_]\w*(?=\s*\()/, alias: 'function' },
    constant: /\b[A-Z][A-Z\d_]+\b/,
    'maybe-class-name': /\b[A-Z]\w*[a-z]\w*\b/,
    'property-access': { pattern: /(\.)[A-Za-z_]\w*/, lookbehind: true },
  })
}

export {}
