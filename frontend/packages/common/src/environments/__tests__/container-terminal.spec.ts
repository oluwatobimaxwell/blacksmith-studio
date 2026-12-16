import { describe, expect, it } from 'vitest'
import { logsDrawerTabs } from '../tabs/deployment/utils/logs-drawer-tabs'
import { decodeTerminalOutput, encodeTerminalInput } from '../tabs/deployment/utils/terminal-bytes'
import { serverOfflineLine } from '../tabs/deployment/utils/server-offline-line'
import { terminalPath } from '../tabs/deployment/utils/terminal-path'

describe('the container terminal', () => {
  it('should carry typed text as UTF-8 in base64, and draw printed bytes back', () => {
    const sent = encodeTerminalInput('ls ✓\r')

    expect(new TextDecoder().decode(decodeTerminalOutput(sent))).toBe('ls ✓\r')
  })

  it('should open on the container of the deploy, at its size', () => {
    expect(terminalPath('p1', 'd1', 'shop-web-1', 120, 32)).toBe(
      '/ws/deployments/p1/deployments/d1/terminal/?container=shop-web-1&cols=120&rows=32',
    )
  })

  it('should offer the terminal tab only to those who manage the project', () => {
    expect(logsDrawerTabs(false).map((tab) => tab.value)).toEqual(['details', 'logs'])
    expect(logsDrawerTabs(true).map((tab) => tab.value)).toEqual(['details', 'logs', 'terminal'])
  })
})

describe('serverOfflineLine', () => {
  it('should say the services are only as the offline server last reported them', () => {
    expect(serverOfflineLine(null)).toBe(
      'The server is offline. These are its services as it last reported them, and they may not be running now.',
    )
  })
})
