/** The marks words can carry on the board that are on or off. */
export type WordMark = 'bold' | 'italic' | 'underline' | 'strike' | 'code'

export const WORD_MARKS: readonly WordMark[] = ['bold', 'italic', 'underline', 'strike', 'code']

/** One run of words and the marks on it: those on or off, the link it goes to and the colour it is in. */
export type MarkedRun = { text: string; link?: string; color?: string } & Partial<Record<WordMark, true>>

type Carried = Omit<MarkedRun, 'text'>

interface Delimiter {
  open: string
  marks: WordMark[]
  /** Whether it must stand apart from letters and digits, as `_` must, so a name like `user_id` stays as typed. */
  apart?: boolean
}

const DELIMITERS: readonly Delimiter[] = [
  { open: '`', marks: ['code'] },
  { open: '***', marks: ['bold', 'italic'] },
  { open: '**', marks: ['bold'] },
  { open: '++', marks: ['underline'] },
  { open: '~~', marks: ['strike'] },
  { open: '*', marks: ['italic'] },
  { open: '_', marks: ['italic'], apart: true },
]

/** `[words](address)` and `{c:blue}words{/c}`, the marks that carry a value. */
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)/
const COLOUR = /^\{c:(#[0-9a-fA-F]{6}|[a-z]+)\}/
const COLOUR_END = '{/c}'

const isWordy = (char: string | undefined) => !!char && /[\p{L}\p{N}]/u.test(char)

/** Where a delimiter opened at `from` closes: the first match not followed by its own character, so `**a *b***` reads
 *  as bold round an italic. */
function closeOf(line: string, from: number, delimiter: Delimiter): number {
  const { open } = delimiter
  for (let at = line.indexOf(open, from); at !== -1; at = line.indexOf(open, at + 1)) {
    const after = line[at + open.length]
    if (open === '`') return at
    if (after === open[0]) continue
    if (delimiter.apart && isWordy(after)) continue
    return at
  }
  return -1
}

/** A mark that carries a value opening at `at`: its words, the value, and how far it reaches. */
function valuedAt(line: string, at: number): { inner: string; carried: Carried; end: number } | null {
  const rest = line.slice(at)
  const link = LINK.exec(rest)
  if (link) return { inner: link[1]!, carried: { link: link[2]! }, end: at + link[0].length }
  const colour = COLOUR.exec(rest)
  if (colour) {
    const close = line.indexOf(COLOUR_END, at + colour[0].length)
    if (close > at + colour[0].length)
      return {
        inner: line.slice(at + colour[0].length, close),
        carried: { color: colour[1]! },
        end: close + COLOUR_END.length,
      }
  }
  return null
}

function runsOf(line: string, carried: Carried): MarkedRun[] {
  const runs: MarkedRun[] = []
  let plain = ''
  let at = 0
  const flush = () => {
    if (plain) runs.push({ text: plain, ...carried })
    plain = ''
  }
  while (at < line.length) {
    const valued = valuedAt(line, at)
    if (valued) {
      flush()
      runs.push(...runsOf(valued.inner, { ...carried, ...valued.carried }))
      at = valued.end
      continue
    }
    const opened = DELIMITERS.find(
      (delimiter) => line.startsWith(delimiter.open, at) && !(delimiter.apart && isWordy(line[at - 1])),
    )
    if (opened) {
      const start = at + opened.open.length
      const close = closeOf(line, start, opened)
      const inner = close > start ? line.slice(start, close) : ''
      const isCode = opened.marks.includes('code')
      if (inner && (isCode || (inner.trim() === inner && !inner.startsWith(opened.open[0]!)))) {
        flush()
        const marks = { ...carried, ...Object.fromEntries(opened.marks.map((mark) => [mark, true])) }
        runs.push(...(isCode ? [{ text: inner, ...marks }] : runsOf(inner, marks)))
        at = close + opened.open.length
        continue
      }
    }
    plain += line[at]
    at += 1
  }
  flush()
  return runs
}

/** A line of words split into runs by the marks the board knows: `**bold**`, `*italic*` or `_italic_`,
 *  `++underline++`, `~~strike~~`, `code`, `[a link](https://…)` and `{c:blue}a colour{/c}`, which may nest, as in
 *  `**bold *and italic***`. Anything else shows as typed. */
export const markedRuns = (line: string): MarkedRun[] => runsOf(line, {})

const sameMarks = (a: MarkedRun, b: MarkedRun) =>
  WORD_MARKS.every((mark) => !!a[mark] === !!b[mark]) && a.link === b.link && a.color === b.color

/** Runs with neighbours that carry the same marks joined, and empty ones dropped. */
export function joinedRuns(runs: readonly MarkedRun[]): MarkedRun[] {
  const joined: MarkedRun[] = []
  for (const run of runs) {
    if (!run.text) continue
    const last = joined.at(-1)
    if (last && sameMarks(last, run)) joined[joined.length - 1] = { ...last, text: last.text + run.text }
    else joined.push(run)
  }
  return joined
}

/** Words between an opening and a closing, spaces at either end kept outside them so they read back. */
function wrapped(text: string, open: string, close = open) {
  const [, lead, core, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!
  return core ? `${lead}${open}${core}${close}${trail}` : text
}

/** How each level of marks is written, outermost first: what a run is grouped by, and the words round a group. */
type Level = (run: MarkedRun) => string | undefined

function written(
  runs: readonly MarkedRun[],
  levels: readonly Level[],
  wraps: readonly ((key: string) => [string, string])[],
): string {
  if (!levels.length) return runs.map((run) => (run.code ? wrapped(run.text, '`') : run.text)).join('')
  const [keyOf, ...deeper] = levels
  const [wrapOf, ...deeperWraps] = wraps
  let out = ''
  for (let at = 0; at < runs.length;) {
    const key = keyOf!(runs[at]!)
    let end = at
    while (end < runs.length && keyOf!(runs[end]!) === key) end += 1
    const inner = written(runs.slice(at, end), deeper, deeperWraps)
    out += key === undefined ? inner : wrapped(inner, ...wrapOf!(key))
    at = end
  }
  return out
}

const flag = (mark: WordMark) => (run: MarkedRun) => (run[mark] ? mark : undefined)

function writtenWith(runs: readonly MarkedRun[], italic: string) {
  return written(
    runs,
    [(run) => run.link, (run) => run.color, flag('bold'), flag('italic'), flag('underline'), flag('strike')],
    [
      (link) => ['[', `](${link})`],
      (colour) => [`{c:${colour}}`, COLOUR_END],
      () => ['**', '**'],
      () => [italic, italic],
      () => ['++', '++'],
      () => ['~~', '~~'],
    ],
  )
}

/** Runs written back as one line of marked words: italic as `*`, or as `_` where `*` would touch a bold's and read
 *  back wrong. */
export function markedLine(runs: readonly MarkedRun[]): string {
  const joined = joinedRuns(runs)
  const readsBack = (line: string) => {
    const back = joinedRuns(markedRuns(line))
    return (
      back.length === joined.length &&
      back.every((run, at) => run.text === joined[at]!.text && sameMarks(run, joined[at]!))
    )
  }
  return ['*', '_'].map((italic) => writtenWith(joined, italic)).find(readsBack) ?? writtenWith(joined, '*')
}

/** Whether every word of some marked words carries a mark. */
export const isAllMarked = (text: string, mark: WordMark) => {
  const runs = text
    .split('\n')
    .flatMap(markedRuns)
    .filter((run) => run.text.trim())
  return runs.length > 0 && runs.every((run) => run[mark])
}

/** The words with a mark taken off all of them when they all carry it, else put on all of them. */
export function toggledMark(text: string, mark: WordMark): string {
  const on = !isAllMarked(text, mark)
  return text
    .split('\n')
    .map((line) => markedLine(markedRuns(line).map(({ [mark]: _, ...run }) => (on ? { ...run, [mark]: true } : run))))
    .join('\n')
}
