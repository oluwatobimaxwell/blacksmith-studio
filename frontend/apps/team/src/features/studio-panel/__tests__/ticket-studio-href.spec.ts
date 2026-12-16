import { describe, expect, it } from 'vitest'
import { buildPath, type Path } from '@/router/paths'
import type { BuildPathApi } from '@/router/use-build-path'
import { ticketStudioHref } from '../utils/ticket-studio-href'

const p = {
  build: (path: Path, extra: Record<string, string | undefined> = {}) =>
    buildPath(path, { workspaceId: 'w', projectId: 'p', ...extra }),
} as BuildPathApi

describe('ticketStudioHref', () => {
  it("should put a ticket no chat has worked in the studio's composer", () => {
    expect(ticketStudioHref(p, 't1')).toBe('/w/projects/p/studio?start=t1')
  })
})
