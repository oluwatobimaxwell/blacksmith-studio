import { describe, expect, it } from 'vitest'
import type { FixGroup } from '../fix-groups'
import { threatSections } from '../threat-sections'

const group = (key: string, severity: FixGroup['severity']): FixGroup =>
  ({
    key,
    kind: 'config',
    title: key,
    action: '',
    version: '',
    where: `infra/${key}.yml`,
    target: null,
    severity,
    findings: [],
    ticket: null,
    mutedNote: '',
  }) as FixGroup

describe('threatSections', () => {
  it('should group the fixes by how bad, worst first, leaving out a severity with none, and mark the one open', () => {
    const sections = threatSections(
      [group('a', 'medium'), group('b', 'critical'), group('c', 'medium')],
      'open',
      'c',
      (each) => `/s?threat=${each.key}`,
    )

    expect(sections.map((section) => [section.title, section.rows.map((row) => row.group.key)])).toEqual([
      ['Critical', ['b']],
      ['Medium', ['a', 'c']],
    ])
    expect(sections[1]!.rows[1]).toMatchObject({
      to: '/s?threat=c',
      meta: 'Change the setting · infra/c.yml',
      isActive: true,
    })
  })
})
