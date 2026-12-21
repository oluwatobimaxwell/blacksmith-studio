import { BundleFiles } from '../bundle-files.js'

const FILES = [
  'server/index.ts',
  'server/port.ts',
  'skills/plan.md',
  'ui/app.tsx',
  'ui/cards/milestone.html',
  'ui/index.html',
  'ui/logo.svg',
]

describe('BundleFiles', () => {
  it('should carry the skills as written, and the server only when it has no entry to bundle', () => {
    expect(BundleFiles.copied(FILES, 'server/index.ts')).toEqual(['skills/plan.md'])
    expect(BundleFiles.copied(FILES, undefined)).toEqual(['server/index.ts', 'server/port.ts', 'skills/plan.md'])
  })

  it('should name the pages, copied files and bundled entry, never the scripts Vite builds', () => {
    expect(BundleFiles.named(FILES, 'server/index.ts')).toEqual([
      'server/index.js',
      'skills/plan.md',
      'ui/cards/milestone.html',
      'ui/index.html',
      'ui/logo.svg',
    ])
  })
})
