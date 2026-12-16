import { describe, expect, it } from 'vitest'
import type { TargetOverrides } from '@blacksmith/api'
import { bodyOf, draftOf } from '../utils/environment-overrides-draft'
import { serviceEditValues } from '../utils/service-edit-values'
import { webPortLine } from '../utils/web-port-options'

describe('webPortLine', () => {
  it('should say the port the router sends to and where it comes from, in one line', () => {
    expect(webPortLine('auto', '', 8000)).toBe('Automatic: 8000 in the Compose file now')
    expect(webPortLine('auto', '', null)).toBe('Automatic: none in the Compose file yet')
    expect(webPortLine('own', '9000', 8000)).toBe('Set here: 9000')
  })
})

describe('serviceEditValues', () => {
  it('should open on Automatic until a port is set here', () => {
    const file = { port: 8000, ports: [] }
    expect(serviceEditValues(undefined, undefined, file)).toMatchObject({ webPortMode: 'auto', port: '' })
    expect(serviceEditValues(undefined, { name: 'api', isOn: true, port: '9000', isGone: false }, file)).toMatchObject({
      webPortMode: 'own',
      port: '9000',
    })
  })
})

describe('web services without a port', () => {
  it('should save one left to the Compose file with no port, and read it back the same', () => {
    const draft = {
      ...draftOf({ web_services: [{ service: 'web', port: null }] } as TargetOverrides, []),
      webServices: [{ service: 'web', port: '' }],
    }

    expect(bodyOf(draft).web_services).toEqual([{ service: 'web', port: null }])
    expect(draftOf({ web_services: [{ service: 'web', port: null }] } as TargetOverrides, []).webServices).toEqual([
      { service: 'web', port: '' },
    ])
  })
})
