import { describe, expect, it } from 'vitest'
import type { Deployment, MachineChoice, PreviewVariable } from '@blacksmith/api'
import { environmentVariableSchema } from '../../variables/utils/variable-schema'
import { deployStages } from '../tabs/deployment/utils/deploy-stages'
import { deploymentDays } from '../tabs/deployments/utils/deployment-days'
import { deployStageLabel } from '../utils/deploy-stage-label'
import { deploymentDuration } from '../utils/deployment-duration'
import { deploymentSource } from '../utils/deployment-source'
import { deploymentStatus } from '../utils/deployment-status'
import { deploymentTitle } from '../utils/deployment-title'
import { variableSetRows } from '../tabs/variable-set/utils/variable-set-rows'
import { isComposeFile } from '../setup/utils/is-compose-file'
import { deployChecklist } from '../utils/setup-readiness'

const server = (overrides: Partial<MachineChoice> = {}) =>
  ({
    id: 'm1',
    name: 'Server 1',
    state: 'online',
    public_ip: '93.184.216.34',
    reach: { http: true, https: true },
    role: 'manager',
    ...overrides,
  }) as MachineChoice
const variable = (id: string, key: string) => ({ id, key, target: 'compose' }) as PreviewVariable

describe('deployChecklist', () => {
  it('should list what an environment still needs, ports included, and never web services, which are optional', () => {
    const checks = deployChecklist(server({ reach: { http: true, https: false } }), 'Add a server.')

    expect(checks.filter((check) => !check.isMet).map((check) => check.label)).toEqual(['Open on ports 80 and 443'])
  })
})

describe('variableSetRows', () => {
  const shared = [variable('s1', 'API_URL'), variable('s2', 'SENTRY_DSN')]
  const own = [variable('o1', 'API_URL')]

  it("should keep an environment's own apart from the shared ones it reads, and say which wins", () => {
    const rows = variableSetRows(shared, own, false, 'Staging', '')
    expect(rows.own.map((row) => [row.variable.id, row.note])).toEqual([['o1', 'overrides the shared one']])
    expect(rows.inherited.map((row) => [row.variable.id, row.note, row.isOverridden])).toEqual([
      ['s1', "Staging's own wins", true],
      ['s2', undefined, false],
    ])
  })

  it('should show what each it gets resolves to, and nothing for a shared one it overrides', () => {
    const resolved = [
      { key: 'API_URL', value: 'http://localhost:8001', problem: '', is_hidden: false },
      { key: 'SENTRY_DSN', value: 'https://sentry.example/1', problem: '', is_hidden: false },
    ]
    const rows = variableSetRows(shared, own, false, 'Staging', '', resolved)

    expect(rows.own[0]?.resolved?.value).toBe('http://localhost:8001')
    expect(rows.inherited.map((row) => row.resolved?.value)).toEqual([undefined, 'https://sentry.example/1'])
  })

  it('should list the shared set as its own, and match the search in any case', () => {
    const rows = variableSetRows(shared, own, true, 'Shared', 'sentry')
    expect([rows.own.map((row) => row.variable.id), rows.inherited]).toEqual([['s2'], []])
  })
})

describe('isComposeFile', () => {
  it('should take only YAML as a Compose file', () => {
    expect([isComposeFile('deploy/compose.prod.yaml'), isComposeFile('Dockerfile')]).toEqual([true, false])
  })
})

describe('deploymentStatus', () => {
  it('should read a running deploy as deploying and an ended one as live, failed or stopped', () => {
    expect(deploymentStatus({ id: 'd1', state: 'running' }).label).toBe('Deploying')
    expect(deploymentStatus({ id: 'd1', state: 'succeeded' }).label).toBe('Live')
    expect(deploymentStatus({ id: 'd1', state: 'failed' }).label).toBe('Failed')
    expect(deploymentStatus({ id: 'd1', state: 'stopped' }).label).toBe('Stopped')
    expect(deploymentStatus(null).label).toBe('Not deployed')
  })
})

describe('deploymentTitle and deploymentSource', () => {
  it('should name a deploy by its commit and say who or what started it', () => {
    const deployment = {
      commit_message: '',
      commit_sha: 'abc1234def',
      trigger: 'button',
      started_by: 'Ada',
    } as Deployment

    expect(deploymentTitle(deployment)).toBe('abc1234')
    expect(deploymentSource(deployment)).toBe('By Ada')
    expect(deploymentSource({ ...deployment, trigger: 'merge' })).toBe('On merge')
  })
})

describe('environmentVariableSchema', () => {
  it('should take a capitalised name shared or its own, with no frontend rule', () => {
    expect(
      environmentVariableSchema.safeParse({ scope: 'shared', key: 'API_URL', value: 'x', is_secret: true }).success,
    ).toBe(true)
    expect(
      environmentVariableSchema.safeParse({ scope: 'own', key: 'api-url', value: 'x', is_secret: false }).success,
    ).toBe(false)
  })
})

describe('deployStageLabel', () => {
  it('should say where a running deploy has got to, and only that it deploys before the runner says', () => {
    expect(deployStageLabel({ stage: 'build', stage_service: 'web' })).toBe('Building web')
    expect(deployStageLabel({ stage: 'start', stage_service: '' })).toBe('Starting the services')
    expect(deployStageLabel({ stage: '', stage_service: '' })).toBe('Deploying')
  })
})

describe('deploymentDuration', () => {
  it('should have no duration while a deploy runs', () => {
    expect(deploymentDuration({ created_at: '2026-11-18T10:00:00Z', finished_at: null })).toBeNull()
  })
})

describe('deploymentDays', () => {
  it('should group the deploys the filter keeps a day at a time, today first', () => {
    const hoursAgo = (hours: number, state: string) =>
      ({ id: `${hours}`, state, created_at: new Date(Date.now() - hours * 3_600_000).toISOString() }) as Deployment
    const deployments = [hoursAgo(0, 'failed'), hoursAgo(0, 'succeeded'), hoursAgo(50, 'succeeded')]

    expect(
      deploymentDays(deployments, 'all')
        .map((day) => [day.label, day.deployments.length])
        .slice(0, 1),
    ).toEqual([['Today', 2]])
    expect(deploymentDays(deployments, 'failed').flatMap((day) => day.deployments.map((one) => one.state))).toEqual([
      'failed',
    ])
    expect(deploymentDays(deployments, 'all')[0]?.summary).toBe('2 deploys · 1 failed')
  })

  it('should keep the deploys whose commit, branch or starter matches what was typed', () => {
    const deployment = (id: string, message: string) =>
      ({
        id,
        state: 'succeeded',
        commit_message: message,
        commit_sha: `${id}abc`,
        branch: 'main',
        started_by: 'Ada',
        created_at: new Date().toISOString(),
      }) as Deployment

    const days = deploymentDays([deployment('1', 'Card payments'), deployment('2', 'Receipt emails')], 'all', 'receipt')

    expect(days.flatMap((day) => day.deployments.map((one) => one.id))).toEqual(['2'])
  })
})

describe('deployStages', () => {
  it('should mark the stages done, the one under way, and where a deploy failed', () => {
    expect(
      deployStages({ state: 'running', stage: 'build', copies_staging_data: false, stage_service: 'web' })?.map(
        (stage) => `${stage.label}:${stage.status}`,
      ),
    ).toEqual(['Download:done', 'Build web:active', 'Start:waiting', 'Live:waiting'])
    expect(
      deployStages({ state: 'failed', stage: 'start', copies_staging_data: false, stage_service: '' })?.map(
        (stage) => stage.status,
      ),
    ).toEqual(['done', 'done', 'failed', 'waiting'])
    expect(
      deployStages({ state: 'succeeded', stage: 'start', copies_staging_data: false, stage_service: '' })?.every(
        (stage) => stage.status === 'done',
      ),
    ).toBe(true)
    expect(deployStages({ state: 'running', stage: '', copies_staging_data: false, stage_service: '' })).toBeNull()
    expect(
      deployStages({ state: 'stopped', stage: 'build', copies_staging_data: false, stage_service: 'api' })?.map(
        (stage) => stage.status,
      ),
    ).toEqual(['done', 'failed', 'waiting', 'waiting'])
  })

  it("should show copying staging's data only for a deploy that copies it", () => {
    expect(
      deployStages({ state: 'running', stage: 'copy', stage_service: '', copies_staging_data: true })?.map(
        (stage) => `${stage.label}:${stage.status}`,
      ),
    ).toEqual(['Download:done', 'Build:done', "Copy staging's data:active", 'Start:waiting', 'Live:waiting'])
  })
})

describe('deploymentStatus with the deploy being served', () => {
  it('should call only the served deploy live, and an earlier one that went live replaced', () => {
    const succeeded = (id: string) => ({ id, state: 'succeeded' }) as Deployment
    expect(deploymentStatus(succeeded('d3'), 'd3').label).toBe('Live')
    expect(deploymentStatus(succeeded('d1'), 'd3').label).toBe('Replaced')
    expect(deploymentStatus({ id: 'd2', state: 'failed' } as Deployment, 'd3').label).toBe('Failed')
  })
})
