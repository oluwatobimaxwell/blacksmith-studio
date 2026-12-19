import { access, mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import type { Args } from '../../core/args.js'
import { CliError } from '../../core/cli-error.js'
import { PlainStarter } from '../../scaffold/plain-starter.js'
import { ReactStarter } from '../../scaffold/react-starter.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'

/** A starter file a folder may have already, as a git checkout does; the folder's own is kept. */
const KEPT_IF_THERE = new Set(['.gitignore'])

/** The server's own rule for an app's id (`ManifestReader.ID`). */
const ID = /^[a-z0-9][a-z0-9-]{1,38}\.[a-z0-9][a-z0-9-]{1,48}$/

export class InitCommand implements Command {
  readonly name = 'init'
  readonly usage = 'init <folder> [--id <you.app-name>] [--name <name>] [--plain]'
  readonly summary =
    'Start a new app in a folder, in React; --plain for HTML and JavaScript. Files already there are kept.'

  constructor(private readonly out = new Output()) {}

  async run(args: Args): Promise<void> {
    const folder = args.positionals[0]
    if (!folder) throw new CliError('Name the folder to make the app in: `blacksmith-apps init my-app`.')
    const dir = resolve(folder)
    const slug =
      basename(dir)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'app'
    const id = args.flag('id') ?? `me.${slug}`
    if (!ID.test(id)) throw new CliError(`"${id}" can't be an app id: use lower-case words like acme.roadmap.`)
    const starter = args.has('plain') ? PlainStarter : ReactStarter
    const all = Object.entries(starter.files(id, args.flag('name') ?? slug))
    const there = await Promise.all(
      all.map(([path]) =>
        access(join(dir, path)).then(
          () => path,
          () => null,
        ),
      ),
    )
    const taken = there.filter((path): path is string => path !== null)
    const clashing = taken.filter((path) => !KEPT_IF_THERE.has(path))
    if (clashing.length > 0)
      throw new CliError(`${dir} already has ${clashing.join(', ')}: start the app in another folder.`)
    for (const [path, text] of all.filter(([path]) => !taken.includes(path))) {
      await mkdir(dirname(join(dir, path)), { recursive: true })
      await writeFile(join(dir, path), text)
    }
    this.out.line(`Made ${id} in ${dir}.`)
    this.out.line('Next: install its packages, then `blacksmith-apps check` in that folder.')
  }
}
