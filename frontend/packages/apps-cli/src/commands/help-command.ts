import type { Command } from './command.js'
import { Output } from '../core/output.js'

export class HelpCommand implements Command {
  readonly name = 'help'
  readonly usage = 'help'
  readonly summary = 'List the commands.'

  constructor(
    private readonly commands: () => readonly Command[],
    private readonly out = new Output(),
  ) {}

  async run(): Promise<void> {
    this.out.line('blacksmith-apps: make and upload Blacksmith Studio apps.')
    this.out.line()
    for (const each of this.commands()) this.out.line(`  ${each.usage.padEnd(58)} ${each.summary}`)
  }
}
