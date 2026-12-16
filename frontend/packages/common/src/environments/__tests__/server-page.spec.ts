import { describe, expect, it } from 'vitest'
import { serverCharts } from '../tabs/server/utils/server-charts'
import { linkDialogCopy } from '../../machines/utils/link-dialog-copy'
import { nodeOf } from '../utils/deploy-targets'
import { handoverLine, mainLine } from '../tabs/server/utils/node-lines'
import { placementLine } from '../tabs/server/utils/placement-line'
import { handsOverFirst } from '../../machines/utils/hands-over-first'
import { nodeRoleLabel } from '../../machines/utils/node-role'

describe('the server page', () => {
  it('should chart CPU, memory and disk, each with its latest and highest reading, gaps kept', () => {
    const point = (cpu: number | null) => ({ at: '2026-11-20T10:00:00Z', cpu, memory: 40, disk: 70, containers: 3 })

    const [cpu, memory] = serverCharts([point(10), point(55), point(null)])

    expect(cpu?.points.map((each) => each.value)).toEqual([10, 55, null])
    expect([cpu?.latest, cpu?.peak, memory?.label]).toEqual([55, 55, 'Memory'])
  })

  it('should ask for a server that can reach the first one when adding to an infrastructure', () => {
    const adding = linkDialogCopy({ command: null, machine: null, into: { id: 'a', name: 'Production' } })
    const made = linkDialogCopy({
      command: 'curl …',
      machine: { name: 'Box 2' } as never,
      into: { id: 'a', name: 'Production' },
    })

    expect(adding.title).toBe('Add a server to Production')
    expect(adding.description).toContain('ports 2377, 7946 and 4789')
    expect(made.title).toBe('Link Box 2')
    expect(linkDialogCopy({ command: null, machine: null, into: null }).title).toBe('Link a machine')
  })

  it('should take the main for where deploys run, and name it so among the managers', () => {
    const nodes = [
      { id: 'a', role: 'manager', name: 'Box 1' },
      { id: 'b', role: 'manager', name: 'Box 2' },
      { id: 'c', role: 'manager', name: 'Box 3' },
    ] as never[]

    expect(nodeOf({ nodes, main: 'b' })).toMatchObject({ id: 'b' })
    expect(nodeOf({ nodes })).toMatchObject({ id: 'a' })
    expect(nodeRoleLabel({ id: 'b', role: 'manager' }, 'b')).toBe('Main')
    expect(nodeRoleLabel({ id: 'a', role: 'manager' }, 'b')).toBe('Manager')
    expect(mainLine({ nodes }, 'Box 2')).toContain('If another manager goes offline, the rest keep running.')
  })

  it('should say how a move of the main stands, and that removing the main of several hands it over first', () => {
    const infrastructure = {
      id: 'i',
      main: 'a',
      nodes: [
        { id: 'a', name: 'Box 1' },
        { id: 'b', name: 'Box 2' },
      ],
      handing_to: 'b',
      handover_error: '',
    } as never

    expect(handoverLine(infrastructure)).toEqual({
      text: 'Moving to Box 2: services with data stop while they are copied there.',
      isError: false,
    })
    expect(
      handoverLine({
        ...(infrastructure as object),
        handing_to: null,
        handover_error: 'db could not be moved.',
      } as never),
    ).toEqual({ text: 'db could not be moved.', isError: true })
    expect(handsOverFirst({ id: 'a', infrastructure: 'i' }, [infrastructure])).toBe(true)
    expect(handsOverFirst({ id: 'b', infrastructure: 'i' }, [infrastructure])).toBe(false)
  })

  it('should say a service is moving, or why it stays on the main server', () => {
    const nodes = [{ id: 'b', name: 'Box 2' }]
    const placement = { service: 'db', machine: 'a', moving_to: null, error: '', problem: '' }

    expect(placementLine({ ...placement, moving_to: 'b' }, nodes)?.text).toBe(
      'Moving to Box 2: it is stopped while its data is copied there.',
    )
    expect(placementLine({ ...placement, problem: 'web uses a folder of the code.' }, nodes)).toEqual({
      text: 'web uses a folder of the code.',
      isError: false,
    })
    expect(placementLine(placement, nodes)).toBeNull()
  })
})
