import { describe, expect, it } from 'vitest'
import { buildPath, type Path } from '@/router/paths'
import type { BuildPathApi } from '@/shared/hooks/use-build-path'
import { fileStudioHref } from '../utils/file-studio-href'

const p = {
  build: (path: Path, extra: Record<string, string | undefined> = {}) =>
    buildPath(path, { workspaceId: 'w', projectId: 'p', ...extra }),
} as BuildPathApi

describe('fileStudioHref', () => {
  it('should open the file in the studio, on whichever chat it opens', () => {
    expect(fileStudioHref(p, 'docs/a.md')).toBe('/w/projects/p/new?open=docs%2Fa.md')
  })
})
