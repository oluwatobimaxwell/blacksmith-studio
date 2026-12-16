import { describe, expect, it } from 'vitest'
import type { DeployTarget, Deployment, RuntimeHealth } from '@blacksmith/api'
import { environmentHealth, servedStatus } from '../utils/environment-health'
import { serversLine } from '../utils/servers-line'
import { deployStatus } from '../tabs/overview/utils/deploy-status'

const deploy = (id: string, state: string) =>
  ({ id, state, commit_sha: `${id}000000`, commit_message: `Ship ${id}` }) as Deployment
const running: RuntimeHealth = { state: 'running', detail: '' }
const down: RuntimeHealth = { state: 'down', detail: 'Its server, Box, is offline.' }

const environment = (over: Partial<DeployTarget> = {}): DeployTarget =>
  ({
    kind: 'production',
    infrastructure: 'inf-1',
    latest: deploy('d1', 'succeeded'),
    live: deploy('d1', 'succeeded'),
    runtime: running,
    needs_redeploy: false,
    deploy_refusal: '',
    ...over,
  }) as DeployTarget

const kinds = (target: DeployTarget) => environmentHealth(target).notices.map((notice) => notice.kind)

describe('environmentHealth', () => {
  it('should be live with nothing to see while what it serves runs', () => {
    const health = environmentHealth(environment())

    expect([health.status.label, health.notices, health.needsAction]).toEqual(['Live', [], false])
  })

  it('should be down, saying why, while its server is offline though a deploy went live', () => {
    const health = environmentHealth(environment({ runtime: down }))

    expect(health.status).toMatchObject({ key: 'down', label: 'Down', dot: 'danger' })
    expect(health.notices).toEqual([{ kind: 'down', tone: 'danger', text: 'Its server, Box, is offline.' }])
    expect(health.needsAction).toBe(true)
  })

  it('should stay live after a newer deploy failed, naming the failed one', () => {
    const health = environmentHealth(environment({ latest: deploy('d2', 'failed') }))

    expect(health.status.label).toBe('Live')
    expect(health.notices[0]).toEqual({
      kind: 'failed',
      tone: 'danger',
      text: 'Newest deploy failed, still serving the last good one',
      deploymentId: 'd2',
    })
  })

  it('should be failed when its only deploy failed', () => {
    expect(environmentHealth(environment({ latest: deploy('d1', 'failed'), live: null })).status.label).toBe('Failed')
  })

  it('should say deploying over any trouble while a deploy runs', () => {
    expect(environmentHealth(environment({ latest: deploy('d2', 'running'), runtime: down })).status.label).toBe(
      'Deploying',
    )
  })

  it('should ask for a redeploy when its settings changed after its last deploy', () => {
    const health = environmentHealth(environment({ needs_redeploy: true }))

    expect([kinds(environment({ needs_redeploy: true })), health.needsAction]).toEqual([['redeploy'], true])
  })

  it('should ask for servers only of an environment the project deploys to', () => {
    expect(kinds(environment({ infrastructure: null }))).toEqual(['no_servers'])
    expect(kinds(environment({ kind: 'other', infrastructure: null }))).toEqual([])
  })

  it('should say why nothing deploys to a second production, and not ask it for servers', () => {
    const refusal = "The project's production deploys go to Production, so nothing deploys here."
    const health = environmentHealth(
      environment({ infrastructure: null, deploy_refusal: refusal, latest: null, live: null }),
    )

    expect(health.notices).toEqual([{ kind: 'refused', tone: 'muted', text: refusal }])
    expect(health.needsAction).toBe(false)
  })

  it('should not show a feature environment how its branches deploy as a problem', () => {
    expect(
      kinds(
        environment({
          kind: 'feature',
          deploy_refusal: "Each branch deploys here from its work's Preview page in the studio.",
        }),
      ),
    ).toEqual([])
  })
})

describe('deployStatus', () => {
  it('should head an environment whose server is offline as down, with why', () => {
    const status = deployStatus(deploy('d1', 'succeeded'), deploy('d1', 'succeeded'), 'Production', down)

    expect([status.tone, status.headline, status.detail]).toEqual([
      'down',
      'Production is down',
      'Its server, Box, is offline.',
    ])
  })
})

describe('servedStatus', () => {
  it('should read one branch of a feature environment by the same rule', () => {
    expect(
      servedStatus({ latest: deploy('d1', 'succeeded'), live: deploy('d1', 'succeeded'), runtime: down }).label,
    ).toBe('Down')
  })

  it('should read a branch taken down as taken down, whatever its last deploy did', () => {
    expect(
      servedStatus({
        latest: deploy('d1', 'succeeded'),
        live: null,
        runtime: running,
        taken_down_at: '2026-11-22T10:00:00Z',
      }).label,
    ).toBe('Taken down')
  })
})

describe('serversLine', () => {
  it('should name its infrastructure and say how many of its servers are offline', () => {
    expect(serversLine({ infrastructure: 'Main', total: 3, online: 2 })).toEqual({
      text: 'Main · 3 servers, 1 offline',
      isShort: true,
    })
    expect(serversLine({ infrastructure: 'Main', total: 1, online: 1 })).toEqual({
      text: 'Main · 1 server',
      isShort: false,
    })
    expect(serversLine(null)).toBeNull()
  })
})
