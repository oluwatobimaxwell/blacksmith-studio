import { describe, expect, it } from 'vitest'
import { fixGroups } from '../fix-groups'
import { finding } from '../../__tests__/fixtures'
import { nextFixedVersion } from '../version-order'

describe('fixGroups', () => {
  it('should make one fix of a package, upgrading past every advisory in it', () => {
    const [group] = fixGroups([
      finding({ fixedIn: ['1.1.17', '2.1.3'] }),
      finding({ fixedIn: ['1.1.20', '2.1.6'], severity: 'critical' }),
    ])

    expect(group?.action).toBe('Upgrade 1.1.16 → 1.1.20')
    expect(group?.severity).toBe('critical')
    expect(group?.findings).toHaveLength(2)
  })

  it('should put the worst fixes first and say how to deal with a secret', () => {
    const groups = fixGroups([
      finding({ severity: 'medium', package: 'postcss' }),
      finding({ kind: 'secret', severity: 'high', rule: 'generic-api-key', path: 'settings.py', line: 4 }),
    ])

    expect(groups.map((group) => group.title)).toEqual(['Generic API key committed', 'postcss'])
    expect(groups[0]?.where).toBe('settings.py:4')
  })

  it('should say when no release fixes a package yet', () => {
    expect(fixGroups([finding({ fixedIn: [] })])[0]?.action).toBe('1.1.16 has no fixed release yet')
  })
})

describe('fixGroups for settings and environments', () => {
  it('should make one fix per setting or environment problem, with its change and where it is', () => {
    const [config, live] = fixGroups([
      finding({
        kind: 'config',
        title: 'Privileged Containers Enabled',
        path: 'infra/compose.yml',
        line: 4,
        fix: 'Set privileged to false',
      }),
      finding({
        kind: 'infrastructure',
        severity: 'medium',
        title: 'PostgreSQL is open to the internet',
        path: '',
        environment: 'Production',
        service: 'db',
        fix: '',
      }),
    ])

    expect([config?.title, config?.action, config?.where]).toEqual([
      'Privileged Containers Enabled',
      'Set privileged to false',
      'infra/compose.yml:4',
    ])
    expect([live?.action, live?.where]).toEqual(['Change the environment', 'Production · db'])
  })
})

describe('nextFixedVersion', () => {
  it('should compare versions as numbers', () => {
    expect(nextFixedVersion('1.1.9', ['1.1.10', '1.1.8'])).toBe('1.1.10')
  })
})
