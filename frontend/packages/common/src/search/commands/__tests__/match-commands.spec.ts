/**
 * The verb grammar.
 *
 * Two things matter. A verb has to take the whole input, so `goto`
 * lists places instead of searching for the word "goto"; and without
 * a verb, commands have to stay a garnish, because the reader who
 * typed a word meant the things in their project, not the menu.
 */
import { Boxes } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { matchCommands, parseCommandQuery } from '../match-commands'
import type { PaletteCommand, CommandVerb } from '../types'

function command(id: string, label: string, verb: CommandVerb = 'goto'): PaletteCommand {
  return { id, label, verb, href: `/${id}`, icon: Boxes }
}

const CATALOGUE: PaletteCommand[] = [
  command('sprints', 'Sprints'),
  command('notifications', 'Notifications'),
  command('notes-ish', 'Note taking'),
  command('docs', 'Docs'),
  command('new-doc', 'Doc', 'new'),
]

describe('parseCommandQuery', () => {
  it('should read a bare verb as a request for the whole menu', () => {
    expect(parseCommandQuery('goto')).toEqual({ verb: 'goto', term: '' })
  })

  it('should take the words after a verb as the filter', () => {
    expect(parseCommandQuery('goto sprints')).toEqual({
      verb: 'goto',
      term: 'sprints',
    })
  })

  it('should accept the colon the rest of the grammar uses', () => {
    expect(parseCommandQuery('new:doc')).toEqual({ verb: 'new', term: 'doc' })
  })

  it('should leave an ordinary query alone', () => {
    expect(parseCommandQuery('token refresh')).toEqual({
      verb: null,
      term: 'token refresh',
    })
  })

  it('should not read a verb out of the middle of a word', () => {
    expect(parseCommandQuery('gotchas').verb).toBeNull()
  })
})

describe('matchCommands', () => {
  it('should list every command of a bare verb', () => {
    const matched = matchCommands('goto', CATALOGUE)

    expect(matched.map((entry) => entry.id)).toEqual(['sprints', 'notifications', 'notes-ish', 'docs'])
  })

  it('should keep a verb inside its own commands', () => {
    expect(matchCommands('new', CATALOGUE).map((entry) => entry.id)).toEqual(['new-doc'])
  })

  it('should offer nothing for an empty field', () => {
    expect(matchCommands('', CATALOGUE)).toEqual([])
  })

  it('should rank a named prefix above a buried match', () => {
    const matched = matchCommands('goto not', CATALOGUE)

    expect(matched.map((entry) => entry.id)).toEqual(['notifications', 'notes-ish'])
  })

  it('should let an unprompted query surface both verbs', () => {
    expect(matchCommands('doc', CATALOGUE).map((entry) => entry.id)).toEqual(['docs', 'new-doc'])
  })

  it('should cap unprompted commands so results keep the panel', () => {
    const many = Array.from({ length: 8 }, (_, index) => command(`page-${index}`, `Page ${index}`))

    expect(matchCommands('page', many)).toHaveLength(3)
  })
})
