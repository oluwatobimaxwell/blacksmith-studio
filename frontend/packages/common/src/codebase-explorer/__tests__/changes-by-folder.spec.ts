import { describe, expect, it } from 'vitest'
import type { TaskPrFile } from '@blacksmith/api'
import { changesByFolder } from '../utils/changes-by-folder'

const change = (path: string) => ({ path, status: 'modified', additions: 1, deletions: 0, patch: '' }) as TaskPrFile

describe('changesByFolder', () => {
  it('should put each change under every folder above it, and no folder that only shares a prefix', () => {
    const byFolder = changesByFolder(
      new Map([
        ['api/views.py', change('api/views.py')],
        ['api/v2/urls.py', change('api/v2/urls.py')],
        ['README.md', change('README.md')],
      ]),
    )

    expect(byFolder.get('api')?.map((each) => each.path)).toEqual(['api/views.py', 'api/v2/urls.py'])
    expect(byFolder.get('api/v2')?.map((each) => each.path)).toEqual(['api/v2/urls.py'])
    expect(byFolder.has('ap')).toBe(false)
    expect(byFolder.has('')).toBe(false)
  })
})
