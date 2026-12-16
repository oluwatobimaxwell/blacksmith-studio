/**
 * Documents authored as markdown files open `# Their Own Title`,
 * which is right in a file and wrong on a page that has already put
 * the title in a heading with an eyebrow above and a summary below.
 */
import { describe, expect, it } from 'vitest'
import { stripRepeatedTitle } from '../strip-repeated-title'

describe('stripRepeatedTitle', () => {
  it('should drop an opening heading that only repeats the title', () => {
    const body = '# Two people, one slot\n\nBooking looks like the easy half.'

    expect(stripRepeatedTitle(body, 'Two people, one slot')).toBe('Booking looks like the easy half.')
  })

  it('should not care about case or punctuation', () => {
    const body = '# Hiding a Button Is Not Security\n\nRole answers one.'

    expect(stripRepeatedTitle(body, 'Hiding a button is not security')).toBe('Role answers one.')
  })

  it('should keep a first heading that says something new', () => {
    // The common case, and the one that must not be eaten: a document
    // whose first section is not its own name.
    const body = '# Three copies, not one\n\nUp to now there has been one.'

    expect(stripRepeatedTitle(body, 'Somewhere other than your laptop')).toBe(body)
  })

  it('should leave a body that does not open with a heading', () => {
    const body = 'Seven sprints of work exist and nobody can use any of it.'

    expect(stripRepeatedTitle(body, 'Somewhere other than your laptop')).toBe(body)
  })

  it('should not mistake a deeper heading for the title', () => {
    const body = '## Two people, one slot\n\nBooking looks like the easy half.'

    expect(stripRepeatedTitle(body, 'Two people, one slot')).toBe(body)
  })

  it('should survive leading blank lines', () => {
    const body = '\n\n# Opening the doors\n\nEverything so far has been used.'

    expect(stripRepeatedTitle(body, 'Opening the doors')).toBe('Everything so far has been used.')
  })
})
