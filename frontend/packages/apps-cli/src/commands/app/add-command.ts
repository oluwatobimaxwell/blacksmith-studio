import { resolve } from 'node:path'
import type { Args } from '../../core/args.js'
import { CliError } from '../../core/cli-error.js'
import { Output } from '../../core/output.js'
import { PageAdder } from '../../scaffold/pages/page-adder.js'
import type { Command } from '../command.js'

export class AddCommand implements Command {
  readonly name = 'add'
  readonly usage = 'add page <name> [--path <path>] [--dir <folder>]'
  readonly summary =
    'Add a page to a React app: its file, its path in the Path enum and its route, loaded when it opens.'

  constructor(private readonly out = new Output()) {}

  async run(args: Args): Promise<void> {
    const [what, name] = args.positionals
    if (what !== 'page' || !name) throw new CliError('Name the page to add: `blacksmith-apps add page ticket-notes`.')
    const written = await new PageAdder(resolve(args.flag('dir') ?? '.')).add(name, args.flag('path'))
    this.out.line(`Added the ${name} page: ${written.join(', ')}.`)
  }
}
