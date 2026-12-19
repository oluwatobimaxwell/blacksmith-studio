import { appChanges } from '../dev/app-changes.js'

describe('appChanges', () => {
  it('should restart the backend for server/ and reload tabs for ui/', () => {
    expect(appChanges(['server/index.ts', 'ui/app.ts'], false)).toEqual(new Set(['server', 'ui']))
  })

  it('should tell Studio again when the manifest, a skill or the file list changed', () => {
    expect(appChanges(['manifest.json'], false)).toEqual(new Set(['app']))
    expect(appChanges(['skills/plan.md'], false)).toEqual(new Set(['app']))
    expect(appChanges([], true)).toEqual(new Set(['app']))
  })

  it("should call for nothing when only the developer's own files changed", () => {
    expect(appChanges(['node_modules/x/index.js', 'ui/.DS_Store', 'dist/a.zip', 'README.md'], false).size).toBe(0)
  })
})
