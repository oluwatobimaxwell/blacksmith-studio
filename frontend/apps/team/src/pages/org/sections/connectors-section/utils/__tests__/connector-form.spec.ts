import { describe, expect, it } from 'vitest'
import { connectorRequest, EMPTY_CONNECTOR_FORM, isConnectorFormReady } from '../connector-form'
import { connectorSignIn, connectorToolsLine } from '../connector-copy'

describe('the add-a-connector form', () => {
  it('should need a name and an address, and a credential only when it signs in with one', () => {
    const named = { ...EMPTY_CONNECTOR_FORM, name: 'Linear', url: 'https://mcp.linear.app/mcp' }

    expect(isConnectorFormReady(EMPTY_CONNECTOR_FORM)).toBe(false)
    expect(isConnectorFormReady(named)).toBe(true)
    expect(isConnectorFormReady({ ...named, auth: 'header' })).toBe(false)
    expect(isConnectorFormReady({ ...named, auth: 'header', credential: 'Bearer x' })).toBe(true)
  })

  it('should send a header and credential only for a shared credential', () => {
    const named = {
      ...EMPTY_CONNECTOR_FORM,
      name: ' Linear ',
      url: 'https://mcp.linear.app/mcp',
      credential: 'left over',
    }

    expect(connectorRequest(named)).toEqual({ name: 'Linear', url: 'https://mcp.linear.app/mcp', auth: 'none' })
    expect(connectorRequest({ ...named, auth: 'header' })).toMatchObject({
      header_name: 'Authorization',
      credential: 'left over',
    })
  })
})

describe('a connector card', () => {
  it('should say how it signs in and count the tools the agent may call', () => {
    const tools = [
      { name: 'a', description: '', read_only: true, setting: 'on' as const },
      { name: 'b', description: '', read_only: false, setting: 'off' as const },
    ]

    expect(connectorSignIn({ auth: 'header' })).toBe('Shared credential: everyone acts as one account')
    expect(connectorToolsLine({ tools })).toBe('1 of 2 tools on')
    expect(connectorToolsLine({ tools: tools.slice(0, 1) })).toBe('1 of 1 tool on')
  })
})
