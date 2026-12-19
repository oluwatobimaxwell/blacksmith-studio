#!/usr/bin/env node
import { Args } from './core/args.js'
import { CliError } from './core/cli-error.js'
import { Commands } from './commands/commands.js'

const SWITCHES = new Set(['no-browser', 'grant-optional', 'remove', 'plain'])

try {
  const args = Args.parse(process.argv.slice(2), SWITCHES)
  const commands = new Commands()
  const command = commands.named(args.command)
  if (!command) throw new CliError(`There is no "${args.command}" command. Run \`blacksmith-apps help\` for the list.`)
  await command.run(args)
} catch (error) {
  process.stderr.write(`${error instanceof CliError ? error.message : String(error)}\n`)
  process.exitCode = 1
}
