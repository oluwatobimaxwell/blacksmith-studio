import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { packageRoot } from '../package-root'

describe('packageRoot', () => {
  it("should find the CLI's own folder, with its templates, from a file inside it", () => {
    const root = packageRoot()
    expect(existsSync(join(root, 'templates', 'server-ts'))).toBe(true)
    expect(packageRoot(join(root, 'dist', 'scaffold', 'template-files.js'))).toBe(root)
  })

  it('should say so outside the package', () => {
    expect(() => packageRoot('/nowhere/at/all.js')).toThrow('@blacksmith/apps-cli')
  })
})
