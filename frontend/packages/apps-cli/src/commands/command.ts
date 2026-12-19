import type { Args } from '../args/args.js'

export interface Command {
  readonly name: string
  readonly usage: string
  readonly summary: string
  run(args: Args): Promise<void>
}
