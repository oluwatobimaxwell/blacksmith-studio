import { describe, expect, it } from 'vitest'
import { deployLogSource } from '../deploy-log-source'
import { logSnippetOf } from '../log-snippet-of'
import { logsInMessage, logsMessage } from '../logs-message'

const DEPLOY = { id: 'dep-1', commit_sha: 'eb928c9abc', branch: 'main' }

describe('logSnippetOf', () => {
  it('should say a build log by its line numbers and where it came from', () => {
    const snippet = logSnippetOf(deployLogSource('build', DEPLOY, 'Staging'), [
      { gutter: '571', text: 'Container db-1  Created' },
      { gutter: '572', text: 'Container api-1  Creating' },
    ])

    expect(snippet).toMatchObject({
      title: 'Build log',
      where: 'deploy eb928c9 of main on Staging',
      ids: 'deployment dep-1, environment Staging',
      range: 'lines 571–572',
      lines: ['571 Container db-1  Created', '572 Container api-1  Creating'],
    })
  })

  it('should say running logs by their times, each line with the service that printed it', () => {
    const snippet = logSnippetOf(deployLogSource('runtime', DEPLOY), [
      { gutter: '22:50:34', service: 'api', text: 'Starting gunicorn' },
      { gutter: '22:50:39', service: 'api', text: 'GET /healthz 200' },
    ])

    expect(snippet.range).toBe('2 lines 22:50:34–22:50:39')
    expect(snippet.where).toBe('deploy eb928c9 of main')
    expect(snippet.lines[0]).toBe('22:50:34 api | Starting gunicorn')
  })
})

describe('logsMessage', () => {
  it('should hand the lines over under where they came from, and read them back out of the message', () => {
    const snippet = logSnippetOf(deployLogSource('build', DEPLOY, 'Staging'), [
      { gutter: '7', text: 'ERROR: no space left on device' },
    ])
    const message = logsMessage([snippet], 'Why did this fail?')

    expect(message).toContain(
      'Log lines · Build log · deploy eb928c9 of main on Staging · line 7 · deployment dep-1, environment Staging',
    )
    const read = logsInMessage(message)
    expect(read.text).toBe('Why did this fail?')
    expect(read.logs).toEqual([
      expect.objectContaining({ title: 'Build log', range: 'line 7', lines: ['7 ERROR: no space left on device'] }),
    ])
  })

  it('should carry what was asked of the lines with them, and read it back', () => {
    const snippet = logSnippetOf(
      deployLogSource('build', DEPLOY, 'Staging'),
      [{ gutter: '7', text: 'ERROR: disk full' }],
      'Why?\nIs it the volume?',
    )
    const message = logsMessage([snippet], '')

    expect(message).toContain('> Why?\n> Is it the volume?\n```log')
    expect(logsInMessage(message).logs[0]).toMatchObject({
      note: 'Why?\nIs it the volume?',
      lines: ['7 ERROR: disk full'],
    })
  })

  it('should leave a message with no log lines as it was', () => {
    expect(logsInMessage('Just words')).toEqual({ logs: [], text: 'Just words' })
  })
})
