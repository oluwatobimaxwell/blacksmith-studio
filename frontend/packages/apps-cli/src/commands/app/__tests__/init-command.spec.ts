import { access, readFile, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { appFolder } from '../../../__tests__/app-folder.js'
import { Args } from '../../../core/args.js'
import { CliError } from '../../../core/cli-error.js'
import { Output } from '../../../core/output.js'
import { InitCommand } from '../init-command.js'

describe('InitCommand', () => {
  let dir: string

  afterEach(async () => rm(dir, { recursive: true, force: true }))

  const init = (folder: string) =>
    new InitCommand(new Output(() => undefined)).run(Args.parse(['init', folder, '--id', 'acme.roadmap']))

  it("should start an app in a folder that has other files, keeping the folder's own .gitignore", async () => {
    dir = await appFolder({ 'README.md': '# Mine', '.gitignore': 'secrets/\n' })

    await init(dir)

    await access(join(dir, 'manifest.json'))
    expect(await readFile(join(dir, '.gitignore'), 'utf8')).toBe('secrets/\n')
    expect(await readFile(join(dir, 'README.md'), 'utf8')).toBe('# Mine')
  })

  it('should leave the folder as it was when a file stands where one of its folders goes', async () => {
    dir = await appFolder({ ui: 'not a folder' })

    await expect(init(dir)).rejects.toThrow(/already has ui:/)
    expect(await readdir(dir)).toEqual(['ui'])
  })

  it('should refuse a folder whose files it would write over', async () => {
    dir = await appFolder({ 'manifest.json': '{}' })

    await expect(init(dir)).rejects.toThrow(CliError)
    expect(await readFile(join(dir, 'manifest.json'), 'utf8')).toBe('{}')
  })
})
