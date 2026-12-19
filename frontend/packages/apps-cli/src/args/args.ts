import { CliError } from '../cli-error.js'

/** A command line, read as `<command> [positionals] [--flag value | --flag=value | --switch]`; a flag given twice keeps
 *  every value. */
export class Args {
  private constructor(
    readonly command: string,
    readonly positionals: string[],
    private readonly flags: Map<string, string[]>,
  ) {}

  static parse(argv: string[], switches: ReadonlySet<string> = new Set()): Args {
    const positionals: string[] = []
    const flags = new Map<string, string[]>()
    for (let at = 0; at < argv.length; at++) {
      const word = argv[at] ?? ''
      if (!word.startsWith('--')) {
        positionals.push(word)
        continue
      }
      const [name = '', inline] = word.slice(2).split(/=(.*)/s, 2)
      const value = inline ?? (switches.has(name) ? 'true' : argv[++at])
      if (value === undefined) throw new CliError(`--${name} needs a value.`)
      flags.set(name, [...(flags.get(name) ?? []), value])
    }
    const [command = 'help', ...rest] = positionals
    return new Args(command, rest, flags)
  }

  flag(name: string): string | undefined {
    return this.flags.get(name)?.at(-1)
  }

  all(name: string): string[] {
    return this.flags.get(name) ?? []
  }

  has(name: string): boolean {
    return this.flags.has(name)
  }
}
