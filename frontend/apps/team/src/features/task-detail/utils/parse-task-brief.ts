/** Which of the PM-brief sections this is, once its heading has been
 *  read. `other` covers anything the template does not name. */
export type BriefSectionKind = 'context' | 'outcome' | 'criteria' | 'out-of-scope' | 'open-questions' | 'other'

export interface BriefSection {
  kind: BriefSectionKind
  /** The heading as written, so an unrecognised section keeps its name. */
  title: string
  /** Raw markdown under the heading, for the sections rendered as prose. */
  body: string
  /** One entry per bullet, checkbox markers stripped. Empty for prose. */
  items: string[]
}

export interface ParsedBrief {
  /** Markdown before the first heading. Usually empty on AI-written
   *  tickets; hand-written ones sometimes open with a line. */
  preamble: string
  sections: BriefSection[]
  /** No headings at all — the caller should render the description
   *  whole rather than pretend it has a shape. */
  isUnstructured: boolean
}

const HEADING = /^\s{0,3}(#{1,4})\s+(.+?)\s*#*\s*$/
const BULLET = /^\s{0,3}[-*+]\s+(.*)$/
const CHECKBOX = /^\[[ xX]\]\s*/

/**
 * Every heading the brief template writes, mapped to how it should be
 * read. `apps/ai/enrichment/prompts/task_brief_template.py` is the
 * source: Context, Outcome, Acceptance criteria, and the two optional
 * tail sections. The aliases are for the tickets a human wrote by hand.
 */
const KINDS: Array<[BriefSectionKind, string[]]> = [
  ['context', ['context', 'background', 'why']],
  ['outcome', ['outcome', 'outcomes', 'goal', 'what good looks like']],
  ['criteria', ['acceptance criteria', 'acceptance', 'criteria', 'definition of done']],
  ['out-of-scope', ['out of scope', 'not in scope', 'non-goals']],
  ['open-questions', ['open questions', 'open question', 'questions']],
]

function classify(title: string): BriefSectionKind {
  const normalized = title
    .trim()
    .toLowerCase()
    .replace(/\s*\(optional\)$/, '')
  for (const [kind, aliases] of KINDS) {
    if (aliases.includes(normalized)) return kind
  }
  return 'other'
}

/**
 * Bullets, with wrapped lines folded back into the bullet they belong
 * to. A criterion routinely runs past one line in the source markdown,
 * and splitting it into two list items turns one condition into two.
 */
function parseItems(body: string): string[] {
  const items: string[] = []
  let open: string[] | null = null

  for (const line of body.split('\n')) {
    const bullet = BULLET.exec(line)
    if (bullet) {
      if (open) items.push(open.join(' '))
      open = [(bullet[1] ?? '').replace(CHECKBOX, '').trim()]
      continue
    }
    if (!open) continue
    if (!line.trim()) {
      items.push(open.join(' '))
      open = null
      continue
    }
    open.push(line.trim())
  }

  if (open) items.push(open.join(' '))
  return items.filter(Boolean)
}

/**
 * Reads a task description into the sections it was written as.
 *
 * Every AI-written ticket follows one template, so the page does not
 * have to render 700 words of markdown at a single weight and leave
 * the reader to find the part that says what they have to deliver.
 * Parsing it lets the acceptance criteria be drawn as the deliverable
 * they are, and the tail sections be folded away until asked for.
 *
 * A description with no headings comes back `isUnstructured` rather
 * than force-fitted: a hand-written one-liner has no shape to impose.
 */
export function parseTaskBrief(description: string): ParsedBrief {
  const source = (description ?? '').trim()
  if (!source) {
    return { preamble: '', sections: [], isUnstructured: true }
  }

  const lines = source.split('\n')
  const preamble: string[] = []
  const sections: BriefSection[] = []
  let current: { title: string; lines: string[] } | null = null

  const close = () => {
    if (!current) return
    const body = current.lines.join('\n').trim()
    const kind = classify(current.title)
    sections.push({
      kind,
      title: current.title,
      body,
      items: parseItems(body),
    })
    current = null
  }

  for (const line of lines) {
    const heading = HEADING.exec(line)
    if (heading) {
      close()
      current = { title: heading[2] ?? '', lines: [] }
      continue
    }
    if (current) current.lines.push(line)
    else preamble.push(line)
  }
  close()

  if (!sections.length) {
    return { preamble: source, sections: [], isUnstructured: true }
  }

  return {
    preamble: preamble.join('\n').trim(),
    sections,
    isUnstructured: false,
  }
}
