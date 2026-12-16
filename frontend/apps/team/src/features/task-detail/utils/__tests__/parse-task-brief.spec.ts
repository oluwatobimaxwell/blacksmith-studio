import { describe, expect, it } from 'vitest'
import { parseTaskBrief } from '../parse-task-brief'

const BRIEF = [
  '## Context',
  'The Restaurants tab renders from hardcoded samples.',
  '',
  '## Outcome',
  'The engineers can open one written agreement.',
  '',
  '## Acceptance criteria',
  '- [ ] The agreement names the six card fields the tab needs —',
  '  name, image, rating, delivery time, fee and price category',
  '- [ ] The agreement states what the tab shows while waiting',
  '',
  '## Out of scope',
  '- Building the local service (separate task)',
  '- Wiring the tab to fetch (separate task)',
].join('\n')

describe('parseTaskBrief', () => {
  it('should read the template sections the brief was written as', () => {
    const brief = parseTaskBrief(BRIEF)

    expect(brief.isUnstructured).toBe(false)
    expect(brief.sections.map((s) => s.kind)).toEqual(['context', 'outcome', 'criteria', 'out-of-scope'])
  })

  it('should keep a wrapped criterion as one criterion', () => {
    // A condition that runs past one line in the markdown source is
    // still one condition. Splitting on newlines turns five criteria
    // into eight and quietly invents requirements.
    const criteria = parseTaskBrief(BRIEF).sections.find((s) => s.kind === 'criteria')

    expect(criteria?.items).toHaveLength(2)
    expect(criteria?.items[0]).toContain('price category')
  })

  it('should strip the checkbox markers off criteria', () => {
    // They render as dead controls that look live — the page shows
    // numbered conditions instead, so the marker must not survive.
    const criteria = parseTaskBrief(BRIEF).sections.find((s) => s.kind === 'criteria')

    expect(criteria?.items.every((i) => !i.startsWith('['))).toBe(true)
  })

  it('should keep an unrecognised heading under its own name', () => {
    const [section] = parseTaskBrief('## Rollout plan\nShip behind a flag.').sections

    expect(section?.kind).toBe('other')
    expect(section?.title).toBe('Rollout plan')
  })

  it('should treat a heading-less description as unstructured', () => {
    // A hand-written one-liner has no shape, and inventing one for it
    // would render an empty Context section on a ticket that has none.
    const brief = parseTaskBrief('Fix the flaky login test.')

    expect(brief.isUnstructured).toBe(true)
    expect(brief.preamble).toBe('Fix the flaky login test.')
  })

  it('should treat an empty description as unstructured', () => {
    expect(parseTaskBrief('   ').isUnstructured).toBe(true)
  })

  it('should read an optional heading as the section it names', () => {
    // The template writes `## Out of scope (optional)` verbatim often
    // enough that the suffix has to be tolerated.
    const [section] = parseTaskBrief('## Out of scope (optional)\n- Nothing').sections

    expect(section?.kind).toBe('out-of-scope')
  })
})
