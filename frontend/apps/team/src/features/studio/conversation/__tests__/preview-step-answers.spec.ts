import { describe, expect, it } from 'vitest'
import type { Environment } from '@blacksmith/api'
import { deployAnswerTail } from '../utils/deploy-answer-tail'
import { deployOfStep } from '../utils/deploy-of-step'
import { previewVerdict } from '../utils/preview-verdict'
import { serverHealthBadge } from '../utils/server-health-badge'
import { serverReadings } from '../utils/server-readings'

const HEALTH = [
  'Box one (runs Feature, Staging): online, runner 1.4.0',
  '  2 CPUs, load 0.3, disk 1.0 GB free of 40 GB, 4 containers running',
  '  problem: disk almost full: 1.0 GB free of 40 GB',
  'Box two (runs Production): offline, runner ?',
  '  ? CPUs, load ?, disk unknown, ? containers running',
  '  no problems seen',
].join('\n')

describe('serverReadings', () => {
  it('should read each server with what runs there, its usage and its problems', () => {
    expect(serverReadings(HEALTH)).toEqual([
      {
        name: 'Box one',
        kinds: ['Feature', 'Staging'],
        state: 'online',
        runner: '1.4.0',
        usage: '2 CPUs, load 0.3, disk 1.0 GB free of 40 GB, 4 containers running',
        problems: ['disk almost full: 1.0 GB free of 40 GB'],
      },
      {
        name: 'Box two',
        kinds: ['Production'],
        state: 'offline',
        runner: '?',
        usage: '? CPUs, load ?, disk unknown, ? containers running',
        problems: [],
      },
    ])
  })

  it('should read none from an answer that names no server', () => {
    expect(serverReadings('This project deploys to no server of its workspace yet.')).toEqual([])
  })

  it('should put an offline server first in the badge, then problems', () => {
    expect(serverHealthBadge(serverReadings(HEALTH))).toEqual({ label: '1 server offline', intent: 'danger' })
    expect(serverHealthBadge(serverReadings(HEALTH.split('\nBox two')[0]!))).toEqual({
      label: '1 problem',
      intent: 'warning',
    })
  })
})

describe('previewVerdict', () => {
  it('should tell a site the studio can show from one that refuses it, naming the headers', () => {
    expect(previewVerdict('https://a.example.com answered 200. The studio can show it.')).toEqual({
      kind: 'shown',
      url: 'https://a.example.com',
      status: '200',
    })
    expect(
      previewVerdict(
        "https://a.example.com answered 200. It refuses to be shown in the studio (https://app.test). The headers that refuse it: x-frame-options: DENY; content-security-policy: frame-ancestors 'self'.",
      ),
    ).toEqual({
      kind: 'refused',
      url: 'https://a.example.com',
      status: '200',
      headers: ['x-frame-options: DENY', "content-security-policy: frame-ancestors 'self'"],
    })
  })

  it('should tell a site that did not answer, and no site at all', () => {
    expect(previewVerdict('https://a.example.com did not answer: timed out.')).toEqual({
      kind: 'down',
      url: 'https://a.example.com',
      reason: 'timed out',
    })
    expect(
      previewVerdict("This ticket's branch is not on a feature environment yet, so there is no site to show.").kind,
    ).toBe('none')
  })
})

describe('deploy steps', () => {
  it("should read a failed deploy's last lines from its answer", () => {
    expect(
      deployAnswerTail('Deploy d1 failed while it was at build (web). Why: x\nIts last lines:\nnpm ERR! oops'),
    ).toBe('npm ERR! oops')
    expect(deployAnswerTail('Deploy d1 succeeded.')).toBe('')
  })

  it("should take the branch's newest deploy only once it began after the step", () => {
    const environments = [
      { kind: 'feature', branch: 'feat/x', latest: { id: 'd1', created_at: '2026-12-06T10:00:00Z' } },
    ] as unknown as Environment[]

    expect(deployOfStep(environments, 'feat/x', '2026-12-06T10:00:30Z')?.id).toBe('d1')
    expect(deployOfStep(environments, 'feat/x', '2026-12-06T11:00:00Z')).toBeNull()
  })
})
