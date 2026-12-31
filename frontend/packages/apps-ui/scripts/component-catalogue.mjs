// Writes COMPONENTS.md: every component and hook an app gets from `@blacksmith/apps-ui`, by entry and part of the kit,
// each with the first sentence of its doc comment, read from the kit's source. `yarn catalogue` writes it again, and a
// test fails while the file written is not what the kit has.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const kit = join(here, '../../ui-kit/src')
export const CATALOGUE = join(here, '../COMPONENTS.md')
/** A declaration a module exports by name: a component, hook or constant. */
const DECLARED = '^export (?:function|const|class) '

/** The entries, what each is, and the kit's barrels it gives. */
const ENTRIES = [
  {
    entry: '@blacksmith/apps-ui',
    about: 'Everything but the editors and file viewers. An app carries only what it imports.',
    parts: [
      ['Atoms', 'atoms/index.ts'],
      ['Molecules', 'molecules/core.ts'],
      ['Organisms', 'organisms/core.ts'],
      ['Layouts', 'layouts/index.ts'],
      ['Hooks', 'hooks/index.ts'],
    ],
  },
  {
    entry: '@blacksmith/apps-ui/editors',
    about:
      'The code editors (Monaco) and rich-text and block editors (BlockNote): heavy, so only in the page that uses them.',
    parts: [
      ['Editors', 'molecules/editors.ts'],
      ['Block editor', 'organisms/block-editor/index.ts'],
    ],
  },
  {
    entry: '@blacksmith/apps-ui/files',
    about: "The file viewers, with the office documents' renderers: heavy, so only in the page that uses them.",
    parts: [['File viewers', 'molecules/files.ts']],
  },
]

const resolveModule = (from, spec) => {
  const base = join(dirname(from), spec)
  return [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(existsSync)
}

/** The values a module exports by name (components, hooks, constants), each with the file it is declared in. */
function exportsOf(file, seen = new Set()) {
  if (seen.has(file)) return []
  seen.add(file)
  const source = readFileSync(file, 'utf8')
  const found = []
  for (const [, spec] of source.matchAll(/export \* from '([^']+)'/g)) {
    const next = resolveModule(file, spec)
    if (next) found.push(...exportsOf(next, seen))
  }
  for (const [, list, spec] of source.matchAll(/export \{([^}]*)\} from '([^']+)'/g)) {
    const next = resolveModule(file, spec)
    for (const part of list.split(',').map((p) => p.trim())) {
      if (!part || part.startsWith('type ')) continue
      const [name, alias] = part.split(/\s+as\s+/)
      found.push({ name: alias ?? name, declared: next, original: name })
    }
  }
  for (const [, name] of source.matchAll(new RegExp(`${DECLARED}(\\w+)`, 'gm')))
    found.push({ name, declared: file, original: name })
  return found
}

/** The first sentence of the doc comment over `name`'s declaration, or ''. */
function summaryOf({ declared, original }) {
  if (!declared) return ''
  const source = readFileSync(declared, 'utf8')
  const at = source.search(new RegExp(`${DECLARED}${original}\\b`, 'm'))
  if (at === -1) return ''
  const before = source.slice(0, at).trimEnd()
  if (!before.endsWith('*/')) return ''
  const comment = before.slice(before.lastIndexOf('/**') + 3, -2)
  const text = comment
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').trim())
    .filter(Boolean)
    .join(' ')
  const sentence = text.match(/^.*?[.!?](\s|$)/)?.[0] ?? text
  return sentence.replace(/\s+/g, ' ').trim()
}

const isPublic = ({ name }) => /^[A-Z][A-Za-z0-9]*$/.test(name) || /^use[A-Z]/.test(name)

/** The layout primitives the entry passes on from Chakra, as its own source lists them. */
function chakraPrimitives() {
  const entry = readFileSync(join(here, '../src/index.ts'), 'utf8')
  const list = entry.match(/export \{([^}]*)\} from '@chakra-ui\/react'/)?.[1] ?? ''
  return list
    .split(',')
    .map((name) => `\`${name.trim()}\``)
    .filter((name) => name !== '``')
}

/** The catalogue as `COMPONENTS.md` should have it. */
export function catalogue() {
  const lines = [
    '# The UI kit an app gets',
    '',
    "Written by `yarn catalogue` from the kit's source: do not edit it by hand. Each line is a component or hook and",
    'the first sentence of its doc comment; its props and the rest are in `@blacksmith/ui-kit/src`, beside it.',
    '',
    `Chakra's layout primitives come from \`@blacksmith/apps-ui\` too: ${chakraPrimitives().join(', ')}.`,
  ]
  for (const { entry, about, parts } of ENTRIES) {
    lines.push('', `## \`${entry}\``, '', about)
    for (const [title, barrel] of parts) {
      const seen = new Set()
      const items = exportsOf(join(kit, barrel))
        .filter(isPublic)
        .filter(({ name }) => !seen.has(name) && seen.add(name))
        .sort((a, b) => a.name.localeCompare(b.name))
      lines.push('', `### ${title}`, '')
      for (const item of items) {
        const summary = summaryOf(item)
        lines.push(`- \`${item.name}\`${summary ? `: ${summary}` : ''}`)
      }
    }
  }
  return `${lines.join('\n')}\n`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(CATALOGUE, catalogue())
