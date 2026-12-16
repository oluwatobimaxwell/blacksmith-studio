import { describe, expect, it } from 'vitest'
import { bodyOf, draftOf } from '../utils/environment-overrides-draft'
import { parsePortPairs, portPairsProblem, portPairsText } from '../utils/port-pairs'
import { serviceEditValues } from '../utils/service-edit-values'

describe('port pairs', () => {
  it('should read ports written as server:container and write them back the same', () => {
    const pairs = parsePortPairs(' 8010:8000,8011:8001 ')

    expect(pairs).toEqual([
      { published: 8010, target: 8000 },
      { published: 8011, target: 8001 },
    ])
    expect(portPairsText(pairs ?? [])).toBe('8010:8000, 8011:8001')
    expect(parsePortPairs('')).toEqual([])
  })

  it('should say why written ports cannot be used', () => {
    expect(portPairsProblem('8010')).toContain('server:container')
    expect(portPairsProblem('70000:80')).toContain('from 1 to 65535')
    expect(portPairsProblem('8010:80, 8010:81')).toBe('Each port on the server can be opened once.')
    expect(portPairsProblem('8010:80')).toBe('')
  })
})

describe('ports in the overrides', () => {
  it("should keep a service's own ports, none, or its Compose file's apart through the form", () => {
    const draft = draftOf({ ports: { relay: [{ published: 8011, target: 8001 }], backend: [] } }, [
      'relay',
      'backend',
      'db',
    ])

    expect(draft.services.map((row) => [row.name, row.ports])).toEqual([
      ['relay', '8011:8001'],
      ['backend', ''],
      ['db', null],
    ])
    expect(bodyOf(draft).ports).toEqual({ relay: [{ published: 8011, target: 8001 }], backend: [] })
  })

  it('should keep a service whose ports are given apart from one whose ports are set, and never send both', () => {
    const draft = draftOf(
      { ports: { backend: [{ published: 8000, target: 8000 }] }, auto_ports: ['backend', 'worker'] },
      ['backend', 'worker', 'db'],
    )

    expect(draft.services.map((row) => [row.name, row.ports, row.autoPorts])).toEqual([
      ['backend', null, true],
      ['worker', null, true],
      ['db', null, false],
    ])
    const body = bodyOf(draft)
    expect([body.auto_ports, body.ports]).toEqual([['backend', 'worker'], null])
    expect(serviceEditValues(draft.services[0], undefined, { port: 8000, ports: [] }).portsMode).toBe('auto')
  })
})
